import * as THREE from 'three';

// Procedural textures are drawn on canvases so the site needs no image assets.
// Each texture's repeat is 1 / (real-world size in inches) because geometry UVs are in inches.

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shade(hex, dl, ds = 0) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, ds, dl);
  return '#' + c.getHexString();
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTexture(c, sizeX, sizeY = sizeX) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / sizeX, 1 / sizeY);
  t.anisotropy = 8;
  return t;
}

export function woodTexture(base, plankWidth = 5) {
  const S = 96, PX = 1024, k = PX / S;
  const [c, ctx] = canvas(PX, PX);
  const r = rng(11);
  const rows = Math.max(1, Math.round(S / plankWidth));
  const rowH = PX / rows;
  for (let i = 0; i < rows; i++) {
    let x = -r() * 48 * k;
    while (x < PX) {
      const len = (30 + r() * 42) * k;
      ctx.fillStyle = shade(base, (r() - 0.5) * 0.09, (r() - 0.5) * 0.06);
      ctx.fillRect(x, i * rowH, len, rowH);
      ctx.globalAlpha = 0.13;
      ctx.strokeStyle = shade(base, -0.15);
      for (let g = 0; g < 8; g++) {
        ctx.lineWidth = 0.6 + r() * 1.4;
        ctx.beginPath();
        const y = i * rowH + 2 + r() * (rowH - 4);
        const amp = r() * 2.5, ph = r() * 6;
        ctx.moveTo(x, y);
        for (let xx = x; xx <= x + len; xx += 16) ctx.lineTo(xx, y + Math.sin(xx * 0.012 + ph) * amp);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(45,28,12,0.5)';
      ctx.fillRect(x, i * rowH, 2, rowH);
      x += len;
    }
    ctx.fillStyle = 'rgba(45,28,12,0.5)';
    ctx.fillRect(0, i * rowH, PX, 1.5);
  }
  return toTexture(c, S);
}

// Fine, seamless wood grain (no board joints) for cabinet doors and panels. Streaks run
// along u; the material turns them vertical.
export function grainTexture(base) {
  const S = 24, PX = 512;
  const [c, ctx] = canvas(PX, PX);
  const r = rng(7);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, PX, PX);
  for (let i = 0; i < 140; i++) {
    ctx.globalAlpha = 0.05 + r() * 0.1;
    ctx.strokeStyle = shade(base, -0.06 - r() * 0.1);
    ctx.lineWidth = 0.6 + r() * 2.2;
    const y = r() * PX, amp = 1 + r() * 4, ph = r() * 6, fr = 0.004 + r() * 0.01;
    for (const dy of [0, PX, -PX]) {
      ctx.beginPath();
      for (let x = 0; x <= PX; x += 8) {
        // whole periods across the tile so it repeats without a seam
        const yy = y + dy + Math.sin((x / PX) * Math.PI * 2 * Math.round(fr * PX / 6 + 1) + ph) * amp;
        x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
      }
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  return toTexture(c, S);
}

// Vertical vinyl siding (board and batten look): u runs along the wall, v up.
export function sidingTexture(color, module = 8) {
  const S = module * 3, PX = 384, k = PX / S;
  const [c, ctx] = canvas(PX, PX);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, PX, PX);
  for (let i = 0; i < 3; i++) {
    const x = i * module * k;
    ctx.fillStyle = shade(color, -0.12);
    ctx.fillRect(x, 0, 0.35 * k, PX); // shadow line of the batten
    ctx.fillStyle = shade(color, 0.07);
    ctx.fillRect(x + 0.35 * k, 0, 0.8 * k, PX); // lit face of the batten
    ctx.fillStyle = shade(color, -0.05);
    ctx.fillRect(x + (module / 2) * k, 0, 0.2 * k, PX); // groove midway
  }
  return toTexture(c, S);
}

// Board and batten vinyl siding: flat boards with a raised batten, `bat` wide, every `module`
// inches; u runs along the wall, v up. (Lighter is taken as higher by normalFromTexture.)
export function boardBattenTexture(color, module = 7, bat = 1.5) {
  const n = 3, S = module * n, PX = 512, k = PX / S;
  const [c, ctx] = canvas(PX, PX);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, PX, PX);
  for (let i = 0; i < n; i++) {
    const x = (i * module + (module - bat) / 2) * k, bar = (dx, w, l) => { ctx.fillStyle = shade(color, l); ctx.fillRect(x + dx * k, 0, w * k, PX); };
    bar(0, bat, 0.06); // the batten's face
    bar(0, 0.16, 0.13); // its lit edge
    bar(bat, 0.4, -0.17); // and the shadow it throws on the board
    bar(bat + 0.4, 0.3, -0.07);
  }
  return toTexture(c, S);
}

// Concrete masonry units (CMU, 8 × 8 × 16 nominal) in running bond: blocks 15⅝″ × 7⅝″
// with ⅜″ mortar joints, u along the wall, v up, joints on every 8″ course from v = 0.
export function cmuTexture(color, mortar) {
  const SX = 32, SY = 16, k = 16, j = 0.375 * k;
  const [c, ctx] = canvas(SX * k, SY * k);
  const r = rng(21);
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, SX * k, SY * k);
  for (let row = 0; row < 2; row++) {
    for (let col = -1; col < 2; col++) {
      const x = (col * 16 + row * 8) * k, y = row * 8 * k;
      ctx.fillStyle = shade(color, (r() - 0.5) * 0.04);
      ctx.fillRect(x + j / 2, y + j / 2, 16 * k - j, 8 * k - j);
    }
  }
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = shade(color, (r() - 0.5) * 0.16);
    ctx.globalAlpha = 0.5;
    ctx.fillRect(r() * SX * k, r() * SY * k, 1.5, 1.5);
  }
  ctx.globalAlpha = 1;
  return toTexture(c, SX, SY);
}

// Brick (modular, 7⅝ × 2¼ with ⅜″ joints, three courses to 8″) in running bond.
export function brickTexture(color, mortar) {
  const SX = 16, SY = 8, k = 24, j = 0.375 * k, course = 8 / 3;
  const [c, ctx] = canvas(SX * k, SY * k);
  const r = rng(33);
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, SX * k, SY * k);
  for (let row = 0; row < 3; row++) {
    for (let col = -1; col < 2; col++) {
      const x = (col * 8 + (row % 2) * 4) * k, y = row * course * k;
      ctx.fillStyle = shade(color, (r() - 0.5) * 0.14, (r() - 0.5) * 0.06);
      ctx.fillRect(x + j / 2, y + j / 2, 8 * k - j, course * k - j);
    }
  }
  return toTexture(c, SX, SY);
}

// Large natural river stone laid in mortar: rounded, irregular stones up to 18″ across,
// packed close with smaller ones between, in mixed greys, tans and browns, each lit from
// above so it reads as rounded. Tiles every 48″ (stones near an edge wrap round).
export function riverStoneTexture(mortar) {
  const S = 48, PX = 1024, k = PX / S;
  const [c, ctx] = canvas(PX, PX);
  const r = rng(41);
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, PX, PX);
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = shade(mortar, (r() - 0.5) * 0.12);
    ctx.fillRect(r() * PX, r() * PX, 2, 2);
  }
  const tones = ['#9a9286', '#a89f92', '#8c8378', '#b5ab9c', '#7f7a73', '#a39383', '#8e8a84', '#bdb2a1', '#958676', '#857f78', '#a09a90', '#9b8b77'];
  const stones = [], wrap = [-S, 0, S];
  const fits = (x, y, rad) => stones.every((q) => wrap.every((dx) => wrap.every((dy) => Math.hypot(x + dx - q.x, y + dy - q.y) > q.r + rad + 0.3)));
  for (const [r0, r1, tries] of [[6.5, 9, 3000], [4, 6.5, 4000], [2.2, 4, 6000], [1.1, 2.2, 6000]]) {
    for (let i = 0; i < tries; i++) {
      const x = r() * S, y = r() * S, rad = r0 + r() * (r1 - r0);
      if (!fits(x, y, rad)) continue;
      // outline: radius wobbling round the stone, flattened a little
      const n = 9, e = 0.88 + r() * 0.12, a = r() * Math.PI, rs = Array.from({ length: n }, () => 0.9 + r() * 0.1);
      stones.push({ x, y, r: rad, e, a, rs, tone: tones[Math.floor(r() * tones.length)] });
    }
  }
  const outline = (q, grow) => {
    const pts = q.rs.map((f, i) => { const t = (i / q.rs.length) * Math.PI * 2; return [Math.cos(t) * (q.r * f + grow) * k, Math.sin(t) * (q.r * f + grow) * q.e * k]; });
    ctx.beginPath();
    const mid = (p, q2) => [(p[0] + q2[0]) / 2, (p[1] + q2[1]) / 2];
    let m = mid(pts[pts.length - 1], pts[0]);
    ctx.moveTo(...m);
    for (let i = 0; i < pts.length; i++) { m = mid(pts[i], pts[(i + 1) % pts.length]); ctx.quadraticCurveTo(...pts[i], ...m); }
    ctx.closePath();
  };
  for (const q of stones) {
    for (const dx of wrap) for (const dy of wrap) {
      const cx = (q.x + dx) * k, cy = (q.y + dy) * k, R = (q.r + 1) * k;
      if (cx < -R || cx > PX + R || cy < -R || cy > PX + R) continue;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(q.a);
      // soft shadow in the joint below, then the stone, lit from above
      ctx.save();
      ctx.translate(0.15 * k, 0.3 * k);
      ctx.fillStyle = 'rgba(45, 40, 34, 0.28)';
      outline(q, 0.2);
      ctx.fill();
      ctx.restore();
      const g = ctx.createRadialGradient(-0.3 * q.r * k, -0.35 * q.r * k, 0.05 * q.r * k, 0, 0, 1.05 * q.r * k);
      g.addColorStop(0, shade(q.tone, 0.12));
      g.addColorStop(0.55, shade(q.tone, 0.03));
      g.addColorStop(1, shade(q.tone, -0.07));
      ctx.fillStyle = g;
      outline(q, 0);
      ctx.fill();
      ctx.restore();
    }
  }
  // fine grain and flecks on the stones
  for (let i = 0; i < 12000; i++) {
    ctx.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '30,25,20'}, ${0.03 + r() * 0.06})`;
    ctx.fillRect(r() * PX, r() * PX, 1.5, 1.5);
  }
  return toTexture(c, S);
}

// Standing-seam metal roofing: 16″ panels, a raised seam between each running up the slope
// (u along the eave, v up the slope), with a light highlight and shadow either side.
export function standingSeamTexture(color) {
  const S = 16, PX = 256, k = PX / S;
  const [c, ctx] = canvas(PX, PX);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, PX, PX);
  // a faint stiffening rib in the middle of each panel
  ctx.fillStyle = shade(color, -0.025);
  ctx.fillRect(PX / 2 - 0.15 * k, 0, 0.3 * k, PX);
  // the seam: shadow, raised rib, highlight
  ctx.fillStyle = shade(color, -0.12);
  ctx.fillRect(0, 0, 0.35 * k, PX);
  ctx.fillStyle = shade(color, 0.04);
  ctx.fillRect(0.35 * k, 0, 0.45 * k, PX);
  ctx.fillStyle = shade(color, -0.06);
  ctx.fillRect(0.8 * k, 0, 0.25 * k, PX);
  return toTexture(c, S);
}

// Asphalt shingles: u along the eave, v up the slope.
export function shingleTexture(color) {
  const S = 36, PX = 512, k = PX / S, course = 5.625;
  const [c, ctx] = canvas(PX, PX);
  const r = rng(9);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, PX, PX);
  for (let i = 0; i < 3000; i++) {
    ctx.fillStyle = shade(color, (r() - 0.5) * 0.12);
    ctx.fillRect(r() * PX, r() * PX, 1.5, 1.5);
  }
  for (let row = 0; row * course < S; row++) {
    const y = row * course * k;
    ctx.fillStyle = shade(color, -0.1);
    ctx.fillRect(0, y, PX, 0.25 * k);
    for (let x = ((row % 2) * 6 + r() * 3) * k; x < PX; x += (10 + r() * 5) * k) ctx.fillRect(x, y, 0.2 * k, course * k);
  }
  return toTexture(c, S);
}

// Stacked ledgestone veneer: courses of long, thin stones in mixed grays.
export function stoneTexture(color) {
  const S = 36, PX = 512, k = PX / S;
  const [c, ctx] = canvas(PX, PX);
  const r = rng(13);
  ctx.fillStyle = shade(color, -0.2);
  ctx.fillRect(0, 0, PX, PX);
  let y = 0;
  const rows = [];
  while (y < S - 1.2) { const h = 1.2 + r() * 2.6; rows.push([y, Math.min(h, S - y)]); y += h; }
  rows[rows.length - 1][1] = S - rows[rows.length - 1][0];
  for (const [ry, rh] of rows) {
    let x = -r() * 8;
    while (x < S) {
      const w = 4 + r() * 12;
      for (const dx of [0, -S, S]) {
        ctx.fillStyle = shade(color, (r() - 0.5) * 0.16, (r() - 0.5) * 0.04);
        ctx.fillRect((x + dx) * k + 1, ry * k + 1, w * k - 2, rh * k - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect((x + dx) * k + 1, ry * k + 1, w * k - 2, 0.25 * k);
      }
      x += w;
    }
  }
  return toTexture(c, S);
}

export function tileTexture(color, grout, tileW = 6, tileH = 3) {
  const cols = 4, rows = 4, k = 24;
  const SX = tileW * cols, SY = tileH * rows;
  const [c, ctx] = canvas(SX * k, SY * k);
  const r = rng(5);
  const g = 0.14 * k;
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, SX * k, SY * k);
  for (let row = 0; row < rows; row++) {
    const off = (row % 2) * tileW / 2;
    for (let col = -1; col <= cols; col++) {
      const x = (col * tileW + off) * k, y = row * tileH * k;
      const w = tileW * k, h = tileH * k;
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      const base = shade(color, (r() - 0.5) * 0.03);
      grad.addColorStop(0, shade(base, 0.03));
      grad.addColorStop(1, shade(base, -0.02));
      ctx.fillStyle = grad;
      ctx.fillRect(x + g / 2, y + g / 2, w - g, h - g);
    }
  }
  return toTexture(c, SX, SY);
}

export function speckleTexture(color) {
  const S = 30, PX = 512;
  const [c, ctx] = canvas(PX, PX);
  const r = rng(3);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, PX, PX);
  for (let i = 0; i < 2600; i++) {
    const dark = r() < 0.55;
    ctx.fillStyle = shade(color, dark ? -0.08 - r() * 0.18 : 0.05 + r() * 0.08);
    ctx.globalAlpha = 0.25 + r() * 0.5;
    const s = 0.6 + r() * 2.2;
    ctx.fillRect(r() * PX, r() * PX, s, s);
  }
  ctx.globalAlpha = 1;
  return toTexture(c, S);
}

// Photo-based (PBR) materials: seamless photos of real materials with their relief (normal)
// and shine (roughness) maps, CC0 from Poly Haven and ambientCG, in assets/textures.
// size: the inches one tile of the photo covers (the textures' UVs are in inches).
const PHOTO_SETS = {
  cedar: 44.5, // Poly Haven "Japanese cedar planks", vertical boards
  stone: 98.4, // Poly Haven "Castle wall slates", stacked stone
  flagstone: 82.3, // Poly Haven "Slate driveway", bluestone flags in mortar
  grass: 55.1, // ambientCG "Grass004"
  gravel: 59.1, // ambientCG "Gravel022"
};
const photoCache = {};
export function photoMaps(name) {
  if (photoCache[name]) return photoCache[name];
  const size = PHOTO_SETS[name], loader = new THREE.TextureLoader();
  const load = (kind, srgb) => {
    const t = loader.load(new URL(`../assets/textures/${name}_${kind}.jpg`, import.meta.url).href);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / size, 1 / size);
    t.anisotropy = 8;
    return t;
  };
  return (photoCache[name] = { map: load('color', true), normalMap: load('normal'), roughnessMap: load('rough') });
}
// Turn a material into a photo material: its photo maps, roughness 1 (the map sets it),
// the colour as a tint over the photo
export function usePhoto(mat, name, { tint = '#ffffff', normal = 1 } = {}) {
  Object.assign(mat, photoMaps(name), { roughness: 1 });
  mat.color.set(tint);
  mat.normalScale.set(normal, normal);
  mat.needsUpdate = true;
  return mat;
}

// A relief (normal) map worked out from a painted texture's light and dark: darker paint is
// taken as lower (grooves, joints, the shadow side of a batten), so the surface catches the
// light. strength: how steep.
export function normalFromTexture(tex, strength = 2) {
  const src = tex.image, w = src.width, h = src.height;
  const d = src.getContext('2d').getImageData(0, 0, w, h).data;
  const L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255;
  const [c, ctx] = canvas(w, h);
  const out = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const at = (xx, yy) => L[((yy + h) % h) * w + ((xx + w) % w)];
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
      out.data[i] = (-dx / len * 0.5 + 0.5) * 255; // canvas rows run down, v runs up
      out.data[i + 1] = (dy / len * 0.5 + 0.5) * 255;
      out.data[i + 2] = (1 / len * 0.5 + 0.5) * 255;
      out.data[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.copy(tex.repeat);
  t.anisotropy = 8;
  return t;
}

// A photo of a real material (made seamless beforehand), tiled.
// size = [width, height] in inches that the photo covers.
function photoTexture(url, [w, h]) {
  const t = new THREE.TextureLoader().load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / w, 1 / h);
  t.anisotropy = 8;
  return t;
}

export function createMaterials(p) {
  const std = (color, roughness = 0.6, metalness = 0, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  // painted (plain color) or clear-finished wood with vertical grain
  const wooden = (color, grain) => {
    if (!grain) return std(color, 0.42);
    const t = grainTexture(color);
    t.rotation = Math.PI / 2;
    return std('#ffffff', 0.38, 0, { map: t });
  };
  // planks are drawn running along x (plan east–west); turn them for north–south
  // floor: wood planks, or a concrete slab (floorType: 'concrete')
  const floorMap = p.floorType === 'concrete' ? speckleTexture(p.floor) : woodTexture(p.floor, p.floorPlankWidth);
  if (p.floorBoards === 'north-south') floorMap.rotation = Math.PI / 2;
  // countertop stone: a photo of the actual slab when there is one, else a speckle pattern
  const stone = p.counterPhoto
    ? std('#ffffff', 0.18, 0, { map: photoTexture(p.counterPhoto, p.counterPhotoSize || [16, 12]) })
    : std('#ffffff', 0.22, 0, { map: speckleTexture(p.counter) });
  return {
    wall: std(p.walls, 0.92),
    ceiling: std(p.ceiling, 0.95),
    trim: std(p.trim, 0.45),
    floor: std('#ffffff', 0.55, 0, { map: floorMap }),
    cabinet: wooden(p.cabinets, p.cabinetGrain),
    island: wooden(p.island, p.cabinetGrain),
    interior: std(shade(p.cabinets, -0.04), 0.8),
    toeKick: std('#3a3734', 0.85),
    counter: stone,
    cherry: std('#ffffff', 0.3, 0, { map: woodTexture(p.cherry || '#8a4a2c', 6) }), // varnished cherry
    granite: p.counterPhoto ? stone : std('#ffffff', 0.2, 0, { map: speckleTexture(p.granite || p.counter) }),
    // 'counter' = the countertop stone carried up the wall; otherwise a tile color
    backsplash: p.backsplash === 'counter' ? stone : std('#ffffff', 0.18, 0, { map: tileTexture(p.backsplash, p.grout) }),
    hardware: std(p.hardware, 0.3, 0.85),
    steel: std('#d6d9db', 0.28, 1.0),
    black: std('#1a1a1a', 0.45, 0.2),
    blackGlass: std('#0a0a0b', 0.06, 0.3),
    zone: std('#8d8f93', 0.4, 0.2), // induction cooking-zone markings
    glass: new THREE.MeshStandardMaterial({ color: '#e3f1f7', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false }),
    stoolSeat: std(p.stoolSeat, 0.55),
    stoolLeg: std(p.stoolLegs, 0.35, 0.85),
    stoolFrame: std(p.stoolFrame || p.stoolLegs, 0.55),
    pendant: std(p.pendant, 0.3, 0.85, { side: THREE.DoubleSide }),
    bulb: std('#ffffff', 0.4, 0, { emissive: '#ffe0b0', emissiveIntensity: 2.5 }),
    canLens: std('#ffffff', 0.4, 0, { emissive: '#fff4e2', emissiveIntensity: 1.6 }),
  };
}
