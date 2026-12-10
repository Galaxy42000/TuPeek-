import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// The "Realistic" look of the 3D view, and the path-traced "Photo render":
//  • sky lighting from a real outdoor photo (an HDRI, Poly Haven "Kloofendal 48d partly
//    cloudy, pure sky", CC0): it lights the scene and shows in the windows and the metal,
//    and a sharp copy of it is the sky behind the model. The photo's own sun is turned to
//    stand where the sun light (and so the shadows) comes from;
//  • ambient occlusion (GTAO): soft shading where surfaces meet, under eaves and awnings;
//  • a photo render: the current view path-traced (three-gpu-pathtracer) for a few seconds,
//    with true soft shadows, light bouncing between surfaces and reflections.
// Files: assets/sky/sky_1k_rgb.png + sky_1k_exp.png (lighting: the HDRI's RGBE pixels,
// colour and shared exponent, as two lossless PNGs), assets/sky/sky_4k.jpg (the backdrop;
// its lower half is repainted as hazy land, since the photo has none).

const asset = (p) => new URL(`../assets/${p}`, import.meta.url).href;

// colour of the haze at the horizon in the backdrop (for the fog, so the far lawn and
// woods fade into the sky)
export const HAZE = new THREE.Color('rgb(151, 156, 171)');
// where the sun stands in the plan: from the south-south-west (plan z = south), at the
// photo's own sun height
const SUN_FROM = new THREE.Vector2(-0.55, 0.83).normalize(); // (x, z)

// GTAO that leaves out glass and other see-through surfaces (and lines, labels, points),
// so the rooms behind a window are shaded rather than the glass
class HouseGTAOPass extends GTAOPass {
  overrideVisibility() {
    const cache = this._visibilityCache;
    this.scene.traverse((o) => {
      cache.set(o, o.visible);
      const m = o.material;
      const seeThrough = m && (Array.isArray(m) ? m.every((x) => x.transparent) : m.transparent);
      if (o.isPoints || o.isLine || o.isSprite || seeThrough) o.visible = false;
    });
  }
}

// An HDR image stored as RGBE in two PNGs (the mantissas as RGB, the shared exponent in
// the second): decoded to a float texture, value = (m + ½) · 2^(e − 136), as in Radiance
// .hdr files. Rows run from the top, as an .hdr's do (flipY on upload).
async function loadRGBE(rgbUrl, expUrl) {
  const pixels = async (url) => {
    const blob = await (await fetch(url)).blob();
    const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const c = document.createElement('canvas');
    c.width = bmp.width;
    c.height = bmp.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bmp, 0, 0);
    return { w: bmp.width, h: bmp.height, d: ctx.getImageData(0, 0, bmp.width, bmp.height).data };
  };
  const [m, e] = await Promise.all([pixels(rgbUrl), pixels(expUrl)]);
  const W = m.w, H = m.h, data = new Float32Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const ex = e.d[i * 4], f = ex ? Math.pow(2, ex - 136) : 0;
    data[i * 4] = (m.d[i * 4] + 0.5) * f;
    data[i * 4 + 1] = (m.d[i * 4 + 1] + 0.5) * f;
    data[i * 4 + 2] = (m.d[i * 4 + 2] + 0.5) * f;
    data[i * 4 + 3] = 1;
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
  Object.assign(t, { flipY: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, colorSpace: THREE.LinearSRGBColorSpace });
  t.needsUpdate = true;
  return t;
}

export class Realism {
  constructor({ renderer, scene }) {
    this.renderer = renderer;
    this.scene = scene;
    this.ready = null; // promise of the sky files
    this.sunDir = null; // world direction to the sun (once the sky has loaded)
    this.composer = null;
  }

  // load the sky once: lighting (HDR) and backdrop (JPG); find the photo's sun and the
  // turn that puts it where the sun light is
  load() {
    this.ready ??= (async () => {
      const [hdr, bg] = await Promise.all([
        loadRGBE(asset('sky/sky_1k_rgb.png'), asset('sky/sky_1k_exp.png')),
        new THREE.TextureLoader().loadAsync(asset('sky/sky_4k.jpg')),
      ]);
      const { width: W, height: H, data } = hdr.image;
      // the photo is sky all round (a mirror of the sky below the horizon): below it, hazy
      // land fading to a dim grass colour, as in the backdrop, so the ground doesn't light
      // the house blue from below. Rows run from the top (v = 1) down.
      const mid = H / 2, haze = [0, 0, 0];
      for (let r = mid - 6; r < mid - 2; r++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) haze[c] += data[(r * W + x) * 4 + c] / (4 * W);
      const land = [haze[0] * 0.34, haze[1] * 0.33, haze[2] * 0.3]; // (a neutral ground, so ceilings indoors aren't tinted green)
      for (let r = mid - 3; r < H; r++) {
        const t = Math.min(1, (r - (mid - 3)) / (H * 0.03)), k = t * t * (3 - 2 * t), a = Math.min(1, (r - (mid - 3)) / 4);
        for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) {
          const i = (r * W + x) * 4 + c;
          data[i] = data[i] * (1 - a) + (haze[c] * (1 - k) + land[c] * k) * a;
        }
      }
      // the photo's sun: its brightest texel
      let best = 0, bi = 0;
      for (let i = 0; i < W * mid; i++) {
        const l = data[i * 4] * 0.2126 + data[i * 4 + 1] * 0.7152 + data[i * 4 + 2] * 0.0722;
        if (l > best) { best = l; bi = i; }
      }
      this.sunPeak = best;
      const u = ((bi % W) + 0.5) / W, v = 1 - (Math.floor(bi / W) + 0.5) / H;
      const phi = (u - 0.5) * 2 * Math.PI, theta = (v - 0.5) * Math.PI;
      const hdrSun = new THREE.Vector3(Math.cos(theta) * Math.cos(phi), Math.sin(theta), Math.cos(theta) * Math.sin(phi));
      // the sun light: same height, turned to SUN_FROM; the sky turns with it (three
      // samples an environment at R(−a)·direction for a rotation a about y)
      const flat = Math.hypot(hdrSun.x, hdrSun.z);
      this.sunDir = new THREE.Vector3(SUN_FROM.x * flat, hdrSun.y, SUN_FROM.y * flat).normalize();
      this.turn = Math.atan2(this.sunDir.x, this.sunDir.z) - Math.atan2(hdrSun.x, hdrSun.z);
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      hdr.needsUpdate = true;
      this.hdr = hdr;
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envMap = pmrem.fromEquirectangular(hdr).texture;
      pmrem.dispose();
      bg.mapping = THREE.EquirectangularReflectionMapping;
      bg.colorSpace = THREE.SRGBColorSpace;
      this.backdrop = bg;
    })();
    return this.ready;
  }

  // put the sky on the scene (background: the photo backdrop, or null to keep the caller's)
  applySky({ backdrop = true } = {}) {
    const s = this.scene;
    s.environment = this.envMap;
    s.environmentRotation.set(0, this.turn, 0);
    s.backgroundRotation.set(0, this.turn, 0);
    if (backdrop) s.background = this.backdrop;
  }

  // ---------- ambient occlusion ----------
  ensureComposer(camera) {
    const r = this.renderer, size = r.getSize(new THREE.Vector2());
    if (!this.composer) {
      const target = new THREE.WebGLRenderTarget(size.x * r.getPixelRatio(), size.y * r.getPixelRatio(), { type: THREE.HalfFloatType, samples: 4 });
      this.composer = new EffectComposer(r, target);
      this.renderPass = new RenderPass(this.scene, camera);
      this.gtao = new HouseGTAOPass(this.scene, camera, size.x, size.y);
      this.gtao.updateGtaoMaterial({ radius: 0.5, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 16 });
      this.gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
      this.gtao.blendIntensity = 0.9;
      this.composer.addPass(this.renderPass);
      this.composer.addPass(this.gtao);
      this.composer.addPass(new OutputPass());
    }
    this.renderPass.camera = camera;
    this.gtao.camera = camera;
    return this.composer;
  }
  render(camera) {
    this.ensureComposer(camera).render();
  }
  setSize(w, h) {
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
    this.composer?.setSize(w, h);
  }

  // ---------- photo render (path tracing) ----------
  // starts tracing the scene as seen from `camera`; call photoSample() every frame
  async startPhoto(camera) {
    const { WebGLPathTracer } = await import('three-gpu-pathtracer');
    if (!this.tracer) {
      this.tracer = new WebGLPathTracer(this.renderer);
      Object.assign(this.tracer, { bounces: 6, transmissiveBounces: 4, filterGlossyFactor: 0.5, minSamples: 2, renderDelay: 0, fadeDuration: 300, dynamicLowRes: false, renderScale: 1 });
      this.tracer.textureSize.set(512, 512);
      this.tracer.tiles.set(2, 2);
    }
    // the path tracer lights the scene from the sky photo itself (an equirect image, not
    // the prefiltered one the live view uses), sun included
    this.scene.environment = this.hdr;
    this.scene.environmentIntensity = 1;
    this.scene.background = this.backdrop;
    // the tracer gets a plain copy of what is showing (see traceScene)
    this.traced?.traverse((o) => o.geometry?.dispose());
    this.traced = traceScene(this.scene);
    this.tracer.setScene(this.traced, camera);
    return this.tracer;
  }
  stopPhoto() {
    this.traced?.traverse((o) => o.geometry?.dispose());
    this.traced = null;
  }
  photoSample() {
    this.tracer.renderSample();
    return this.tracer.samples;
  }
}

// A plain copy of the visible scene for the path tracer: one mesh per material (a mesh with
// several materials is split by its groups), world transforms baked in, unindexed, every
// mesh with the same attributes (position, normal, uv, RGBA colour). The tracer merges all
// meshes into one geometry, and meshes as built (shared and grouped geometries, RGB or
// missing colours) came out with the wrong materials and colours.
const TRACEABLE = (m) => m && m.visible !== false && (m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial);
function traceScene(scene) {
  const out = new THREE.Scene();
  for (const k of ['environment', 'environmentIntensity', 'background', 'backgroundIntensity', 'backgroundBlurriness']) out[k] = scene[k];
  out.environmentRotation.copy(scene.environmentRotation);
  out.backgroundRotation.copy(scene.backgroundRotation);
  scene.updateMatrixWorld(true);
  const p = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  scene.traverseVisible((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
    const g = o.geometry, pos = g.attributes.position;
    if (!pos) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const total = g.index ? g.index.count : pos.count;
    const groups = Array.isArray(o.material) && g.groups.length ? g.groups : [{ start: 0, count: total, materialIndex: 0 }];
    const nrm = g.attributes.normal, uv = g.attributes.uv, col = g.attributes.color;
    nm.getNormalMatrix(o.matrixWorld);
    for (const gr of groups) {
      const mat = mats[gr.materialIndex ?? 0];
      if (!TRACEABLE(mat)) continue;
      const end = Math.min(total, gr.start + (Number.isFinite(gr.count) ? gr.count : total));
      const count = end - gr.start;
      if (count <= 0) continue;
      const P = new Float32Array(count * 3), N = new Float32Array(count * 3), U = new Float32Array(count * 2), C = new Float32Array(count * 4).fill(1);
      for (let k = 0; k < count; k++) {
        const i = g.index ? g.index.getX(gr.start + k) : gr.start + k;
        p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        P.set([p.x, p.y, p.z], k * 3);
        if (nrm) { n.fromBufferAttribute(nrm, i).applyMatrix3(nm).normalize(); N.set([n.x, n.y, n.z], k * 3); }
        if (uv) U.set([uv.getX(i), uv.getY(i)], k * 2);
        if (col) C.set([col.getX(i), col.getY(i), col.getZ(i), col.itemSize === 4 ? col.getW(i) : 1], k * 4);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      geo.setAttribute('color', new THREE.BufferAttribute(C, 4));
      if (nrm && !mat.flatShading) geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      else geo.computeVertexNormals(); // (unindexed: flat faces)
      out.add(new THREE.Mesh(geo, mat));
    }
  });
  return out;
}
