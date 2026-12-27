import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildRoom } from './roomBuilder.js';
import { buildHouse } from './houseBuilder.js';
import { buildEnvironment } from './environmentBuilder.js';
import { groundAt } from '../rooms/grading.js';
import { ROOMS } from '../rooms/index.js';
import { IN, fmtIn, fmtFtIn, fmtFt } from './units.js';
import { trueVec, POINTS, capDir } from './compass.js';
import MATERIALS from '../rooms/materials.js';
import { INSULATION_PARTS } from './insulationBuilder.js';
import { overlapReport, resolveOverlaps } from './overlapCheck.js';
import { addBlueprintLines, addSectionLines, planDrawing } from './blueprint.js';
import { gableGeometry } from './roofBuilder.js';
import { Realism, HAZE } from './realism.js';
import { drawSection, planDetails } from './sectionDrawing.js';
import { drawSite } from './siteDrawing.js';
import { drawSeptic } from './septicDrawing.js';
import { createMeasure } from './measureTool.js';
import { buildingHeights, floorHeights, roomHeights, roofSlopes, drawDims, disposeDims, dimsWidth } from './elevationDims.js';
import { createMaterials } from './materialsPanel.js';
import ESTIMATE9 from '../rooms/estimate9.js';
import ESTIMATE12 from '../rooms/estimate12.js';
import { floorStrings, withPorch, crawlStrings, roofStrings, roomStrings, drawPlan, planWords, roomLines } from './planDims.js';

const $ = (s) => document.querySelector(s);
const viewport = $('#viewport');

// ---------- renderer / scene ----------
// alpha: in blueprint mode the scene has no background and the grid paper behind the canvas shows
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.localClippingEnabled = true; // single-room views clip the house model
viewport.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.className = 'label-layer';
viewport.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#e4e9ee');
const pmrem = new THREE.PMREMGenerator(renderer);
const studioEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; // the plain look's soft studio light
scene.environment = studioEnv;
scene.environmentIntensity = 0.5;
// the Realistic look: sky lighting from an outdoor photo, ambient occlusion, photo render
const realism = new Realism({ renderer, scene });

// Two cameras: perspective for the 3D model, orthographic (flat, no perspective) for the
// blueprint's 2D sheets. `camera` is whichever is in use; useCamera switches.
const persp = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.02, 200);
const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 500);
let camera = persp;
// Depth precision depends mostly on the near plane, so it moves out as the camera backs
// away (orbit) and stays a few centimetres out when walking. Faces in the same plane are
// pulled apart by resolveOverlaps when the room is built.
function fitNearPlane() {
  if (camera.isOrthographicCamera) return;
  const near = walk.on ? 0.05 : THREE.MathUtils.clamp(camera.position.distanceTo(controls.target) * 0.015, 0.02, 0.4);
  if (Math.abs(near - camera.near) > camera.near * 0.05) {
    camera.near = near;
    camera.updateProjectionMatrix();
  }
}
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 0.3;
controls.maxDistance = 30;

const hemi = new THREE.HemisphereLight('#ffffff', '#b8a68e', 0.6);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e6', 1.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);

const highlight = new THREE.BoxHelper(undefined, 0x2f7de1);
highlight.visible = false;
highlight.material.depthTest = false;
highlight.renderOrder = 10;
scene.add(highlight);

// ---------- state ----------
let room = null; // result of buildRoom + config
let selected = null;
const opts = { real: !matchMedia('(pointer: coarse)').matches, awnings: true, dimensions: false, roomNames: true, cutaway: true, ceiling: true, dims: false, framing: false, roof: true, plumbing: false, wiring: false, hvac: false, env: false, blueprint: false };
let viewName = 'overview'; // last camera preset, for the blueprint title block ('custom' once the camera is moved)

// ---------- room loading ----------
async function loadRoom(id) {
  stopPhoto();
  const entry = ROOMS.find((r) => r.id === id) || ROOMS[0];
  const cfg = (await entry.load()).default;
  clearDrawn();
  if (room?.env) {
    scene.remove(room.env);
    room.env.traverse((o) => o.geometry?.dispose());
  }
  if (room) {
    scene.remove(room.root);
    room.root.traverse((o) => {
      if (o.isCSS2DObject) o.element.remove();
      if (o.geometry) o.geometry.dispose();
    });
  }
  const built = cfg.kind === 'house' ? buildHouse(cfg, entry.focus) : buildRoom(cfg);
  built.root.scale.setScalar(IN);
  scene.add(built.root);
  // faces sharing a plane would flicker as the camera moves: move the smaller one in front,
  // once the first frame is up (?raw leaves them as built, to compare)
  if (!new URLSearchParams(location.search).has('raw')) {
    setTimeout(() => { if (room?.root === built.root) room.overlaps = resolveOverlaps(built.root, { scale: 1 / IN }); }, 30);
  }
  if (built.clip) clipTo(built);
  room = { ...built, cfg, env: null };
  document.title = `${entry.name} · ${$('.brand').textContent}`;
  $('#room-select').value = entry.id;
  showSize(entry);

  const { H, floor: f } = built.bounds;
  const c = new THREE.Vector3((f.x0 + f.x1) / 2, 0, (f.z0 + f.z1) / 2).multiplyScalar(IN);
  const span = Math.max(f.x1 - f.x0, f.z1 - f.z0) * IN;
  Object.assign(sun.userData, { center: c, H: H * IN });
  sun.userData.span = span;
  placeSun();
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -span;
  sc.right = sc.top = span;
  sc.near = 0.1;
  sc.far = 30;
  sun.userData.span = span;
  controls.maxDistance = Math.max(30, span * 2.2); // room to stand back from wide sites (several houses)
  sc.updateProjectionMatrix();

  select(null);
  applyLabelVisibility();
  $('#framing-toggle').hidden = !room.framing?.layers.length;
  $('#roof-toggle').hidden = !room.roof;
  // a view of one floor (or a room on it) shows that floor's plan sheet only
  document.querySelector('[data-sheet="plan"]').hidden = built.floor === 2;
  document.querySelector('[data-sheet="plan2"]').hidden = !cfg.upper || built.floor === 1;
  if (sheet === 'plan2' && (!cfg.upper || built.floor === 1)) sheet = 'plan';
  if (sheet === 'plan' && built.floor === 2) sheet = 'plan2';
  // the cross sections: on the whole-house views of a version that has them
  // (the site is the same for every version)
  const whole = !built.clip && !built.level, shown = (s) => whole && (onSite(s) || !!cfg.sections);
  for (const s of SECTIONS) document.querySelector(`[data-sheet="${s}"]`).hidden = !shown(s);
  if (SECTIONS.includes(sheet) && !shown(sheet)) sheet = 'plan';
  $('#outside-btn').hidden = !viewPresets().outside;
  $('#photo-btn').hidden = !!built.clip || built.level === 'hvac' || built.level === 'insulation'; // (the path tracer can't clip the model to one room or floor)
  showFraming();
  // the crawl space view opens with the drains on, and puts the box back when you leave it
  const crawl = room.level === 'crawl';
  if (crawl && !opts.plumbing) { opts.plumbing = opts.plumbingAuto = true; } else if (!crawl && opts.plumbingAuto) opts.plumbing = opts.plumbingAuto = false;
  $('#t-plumbing').checked = opts.plumbing;
  if (crawl) applyLabelVisibility(); // (the drains' labels)
  document.querySelector('[data-sheet="plan"]').textContent = crawl ? (cfg.slabWork ? 'Under slab' : 'Crawl space') : '1st floor';
  $('#plumbing-toggle').hidden = !room.plumbing;
  if (room.plumbing) room.plumbing.visible = opts.plumbing;
  // the Heating view opens with the system on, in the same way
  const heat = room.level === 'hvac';
  if (heat && !opts.hvac) { opts.hvac = opts.hvacAuto = true; } else if (!heat && opts.hvacAuto) opts.hvac = opts.hvacAuto = false;
  $('#t-hvac').checked = opts.hvac;
  if (heat) applyLabelVisibility();
  $('#hvac-toggle').hidden = !room.hvac;
  if (room.hvac) room.hvac.visible = opts.hvac;
  showInsulation(entry);
  $('#wiring-toggle').hidden = !room.wiring;
  showMaterials();
  if (room.wiring) room.wiring.visible = opts.wiring;
  const site = cfg.environment && !built.clip && !heat && room.level !== 'insulation';
  $('#env-toggle').hidden = !site;
  // a site with landscaping drawn (environment.show) opens with Surroundings on, until the box is used
  if (site && cfg.environment.show && !opts.envTouched) { opts.env = true; $('#t-env').checked = true; }
  showEnvironment();
  room.awnings = [];
  built.root.traverse((o) => { if (o.name === 'awning') room.awnings.push(o); });
  $('#awnings-toggle').hidden = !room.awnings.length;
  showAwnings();
  applyBlueprint(); // in blueprint mode this also shows the current sheet
  if (!opts.blueprint) {
    setView('overview', false);
    if (backTo?.id === entry.id) { // (unticking Insulation: where the camera was before)
      camera.position.copy(backTo.pos);
      controls.target.copy(backTo.target);
      controls.update();
    }
  }
  if (room.level !== 'insulation') backTo = null;
}

// The Materials box: version 9's materials list, or version 12's (in two parts: weathertight, then finished), beside the model. Its brands also show in the
// details of what you click (window N1, a skylight …), and follow the list when it is edited.
const listFor = {
  onChange: () => { if (selected && materialsList()) select(selected); },
  onClose: () => { $('#t-materials').checked = false; showMaterials(); },
};
const LISTS = { v9: createMaterials(ESTIMATE9, listFor), v12: createMaterials(ESTIMATE12, listFor) };
function materialsList() { return LISTS[$('#room-select').value.split('-')[0]]; }
function showMaterials() {
  const list = materialsList(), on = !!list && $('#t-materials').checked;
  $('#materials-toggle').hidden = !list;
  for (const l of Object.values(LISTS)) if (l !== list) l.show(false);
  list?.show(on);
  document.body.classList.toggle('mat-open', on);
  list?.start();
}
const NO_MAKER = new Set(['windowTbd', 'storefront', 'skylight', 'glassEntryDoor']);
function withBrand(i) {
  const l = materialsList()?.lineFor(i.id);
  return l ? [l, ...(i.materials || []).filter((m) => !NO_MAKER.has(m))] : i.materials;
}

// The Insulation box: ticked, it opens the version's Insulation view (the house faded out);
// unticked, it goes back to the view and the camera it was ticked from. In that view a second
// row has a switch for each part of the insulation.
let backTo = null; // { id, pos, target }
const partsOff = new Set(); // parts switched off, kept from one version to the next
const insulationOf = (id) => { const n = /^v\d+-/.exec(id)?.[0]; return n && ROOMS.find((r) => r.id === `${n}insulation`); };
function showInsulation(entry) {
  const on = room.level === 'insulation', row = $('#insulation-parts');
  $('#insulation-toggle').hidden = !insulationOf(entry.id);
  $('#t-insulation').checked = on;
  // boxes that do nothing there
  for (const id of ['t-roomnames', 't-dimensions', 't-cutaway', 't-ceiling']) $(`#${id}`).closest('label').hidden = on;
  row.hidden = !on;
  row.replaceChildren();
  if (!on) return;
  const has = new Set(room.insulation.children.map((o) => o.userData.part));
  row.append(Object.assign(document.createElement('span'), { className: 'parts-title', textContent: 'Insulation parts' }));
  for (const [key, name] of INSULATION_PARTS) {
    if (key !== 'labels' && !has.has(key)) continue;
    const l = document.createElement('label'), box = Object.assign(document.createElement('input'), { type: 'checkbox', id: `part-${key}`, checked: !partsOff.has(key) });
    box.addEventListener('change', () => { if (box.checked) partsOff.delete(key); else partsOff.add(key); showParts(); });
    l.append(box, ` ${name}`);
    row.append(l);
  }
  showParts();
}
function showParts() {
  for (const o of room.insulation.children) o.visible = !partsOff.has(o.userData.part) && !(o.userData.leader && partsOff.has('labels'));
  if (selected && !visibleInScene(selected)) select(null);
  applyLabelVisibility();
}
function toggleInsulation(on) {
  const id = $('#room-select').value;
  if (on) {
    backTo = { id, pos: camera.position.clone(), target: controls.target.clone() };
    location.hash = insulationOf(id).id;
  } else location.hash = backTo?.id ?? id.replace(/^(v\d+-).*/, '$1building');
}

// the sun light: from the north-west in the plain look; in the Realistic look from where
// the sky photo's sun is (turned to the south-south-west), so shadows match the sky
function placeSun() {
  const { center: c, H, span } = sun.userData;
  if (!c) return;
  if (realOn() && realism.sunDir && room?.level !== 'insulation') sun.position.copy(realism.sunDir).multiplyScalar(Math.max(15, span * 1.3)).add(c);
  else sun.position.set(c.x - span * 0.4, H * 3.2, c.z - span * 0.9);
  sun.target.position.copy(c);
}

// The Realistic look (3D only): the sky photo lights the scene and is the backdrop, the
// sun stands where the photo's sun is, and ambient occlusion is added (not in single-room
// views: their clipped walls would still shade). The plain look: a soft studio light.
const realOn = () => opts.real && !opts.blueprint && !!realism.envMap;
function applyLook() {
  const on = realOn();
  if (on) realism.applySky({ backdrop: false });
  else {
    scene.environment = studioEnv;
    scene.environmentRotation.set(0, 0, 0);
    scene.backgroundRotation.set(0, 0, 0);
  }
  scene.environmentIntensity = on ? 0.75 : 0.5;
  hemi.intensity = on ? 0.05 : 0.6;
  sun.intensity = on ? 2.4 : 1.6;
  renderer.toneMappingExposure = on ? 0.95 : 1.0;
  placeSun();
  applyBackdrop();
}

// Surroundings on: lawn instead of the plain ground plate, a sky with haze at the
// distance, and a wider sun shadow so the nearby trees cast shade on the house.
// The surroundings (whole-house model only) are built the first time they are shown,
// outside the room's own group so the overlap fixer and click-to-inspect leave them alone.
function showEnvironment() {
  if (opts.env && room && !room.env && room.cfg.environment && !room.clip && room.level !== 'hvac' && room.level !== 'insulation') {
    room.env = buildEnvironment(room.cfg.environment, room.cfg);
    room.env.scale.setScalar(IN);
    scene.add(room.env);
    if (opts.blueprint) applyBlueprint();
  }
  const on = !!(opts.env && room?.env);
  // room to stand back and see the whole site
  if (on) controls.maxDistance = Math.max(controls.maxDistance, (room.cfg.environment.radius ?? 2200) * IN * 1.5);
  if (room?.env) room.env.visible = on && !onSection();
  applyBackdrop();
  const span = (sun.userData.span || 10) * (on ? 1.8 : 1), sc = sun.shadow.camera;
  sc.left = sc.bottom = -span;
  sc.right = sc.top = span;
  sc.far = on ? 60 : 30;
  sc.updateProjectionMatrix();
}

// Show only what is inside a box (inches): clip every material, hide labels outside it.
function clipTo(built) {
  const c = built.clip;
  const planes = [
    new THREE.Plane(new THREE.Vector3(1, 0, 0), -c.x0 * IN),
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), c.x1 * IN),
    new THREE.Plane(new THREE.Vector3(0, 0, 1), -c.z0 * IN),
    new THREE.Plane(new THREE.Vector3(0, 0, -1), c.z1 * IN),
  ];
  // one floor of a taller building: clipped above and/or below too
  if (c.y0 !== undefined) planes.push(new THREE.Plane(new THREE.Vector3(0, 1, 0), -c.y0 * IN));
  if (c.y1 !== undefined) planes.push(new THREE.Plane(new THREE.Vector3(0, -1, 0), c.y1 * IN));
  built.clipPlanes = planes; // blueprint materials clip the same way
  built.root.updateMatrixWorld(true);
  const p = new THREE.Vector3();
  built.root.traverse((o) => {
    for (const m of [o.material].flat()) if (m) { m.clippingPlanes = planes; m.clipShadows = true; }
    if (o.isLight && !insideClip(c, o.getWorldPosition(p).divideScalar(IN), 0)) o.visible = false;
  });
  for (const l of built.labels) if (!insideClip(c, l.getWorldPosition(p).divideScalar(IN), 2)) l.userData.outside = true;
}
const insideClip = (c, v, tol) => v.x >= c.x0 - tol && v.x <= c.x1 + tol && v.z >= c.z0 - tol && v.z <= c.z1 + tol && v.y >= (c.y0 ?? -Infinity) - tol && v.y <= (c.y1 ?? Infinity) + tol;

// ---------- camera views ----------
// Defaults are derived from the floor area; a room config can override any of them
// with views: { name: { pos: [x, y, z], target: [x, y, z] } } in inches.
function viewPresets() {
  const { W, D, H, floor: f } = room.bounds, y0 = room.bounds.y0 || 0;
  const fw = f.x1 - f.x0, fd = f.z1 - f.z0, m = Math.max(fw, fd);
  const v = (x, y, z) => new THREE.Vector3(x, y + y0, z).multiplyScalar(IN); // y from the floor of the level shown
  const presets = {
    overview: { pos: v(f.x0 - 0.35 * fw, H + 0.95 * m, f.z0 + fd * 1.65), target: v(f.x0 + fw * 0.55, 24, f.z0 + fd * 0.42) },
    eye: { pos: v(f.x0 + fw * 0.1, 64, f.z1 - 14), target: v(f.x0 + fw * 0.62, 40, f.z0 + D * 0.15) },
    top: { pos: v(f.x0 + fw / 2, 2.4 * m, f.z0 + fd / 2 + 1), target: v(f.x0 + fw / 2, 0, f.z0 + fd / 2) },
  };
  // elevations: level with the middle of the building (ground to roof), far enough back
  // to fit it on screen, square on to its front (`front` in the config) or its right side
  const grade = room.cfg.grade ?? 0, top = room.roof?.top ?? H, cy = (grade + top) / 2;
  const tan = Math.tan(THREE.MathUtils.degToRad(persp.fov / 2));
  const elevation = ([dx, dz]) => {
    const wide = dx ? fd : fw, deep = dx ? fw : fd;
    const dist = deep / 2 + 1.25 * Math.max(wide / 2 / (tan * persp.aspect), (top - grade) / 2 / tan);
    const cx = f.x0 + fw / 2, cz = f.z0 + fd / 2;
    return { pos: v(cx + dx * dist, cy, cz + dz * dist), target: v(cx, cy, cz) };
  };
  presets.front = elevation(PLAN_OUT[frontSide()]);
  presets.side = elevation(PLAN_OUT[RIGHT_OF[frontSide()]]);
  for (const [name, p] of Object.entries(room.views || room.cfg.views || {})) presets[name] = { pos: v(...p.pos), target: v(...p.target) };
  return presets;
}

let tween = null;
function setView(name, animate = true) {
  exitWalk();
  stopPhoto();
  // views from outside show the whole shell: walls stay up so the siding and roof show;
  // top down is the floor plan, so walls cut away and the roof comes off (untick Cut away
  // walls there for a roof plan)
  if (['outside', 'front', 'side'].includes(name)) setCutaway(false);
  if (name === 'top') setCutaway(true);
  const p = viewPresets()[name];
  if (!p) return;
  viewName = name;
  updateTitleBlock();
  if (!animate) {
    camera.position.copy(p.pos);
    controls.target.copy(p.target);
    controls.update();
    return;
  }
  tween = { t0: performance.now(), dur: 900, fromPos: camera.position.clone(), fromTarget: controls.target.clone(), toPos: p.pos, toTarget: p.target };
}

function stepTween(now) {
  if (!tween) return;
  const k = Math.min(1, (now - tween.t0) / tween.dur);
  const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  camera.position.lerpVectors(tween.fromPos, tween.toPos, e);
  controls.target.lerpVectors(tween.fromTarget, tween.toTarget, e);
  if (k >= 1) tween = null;
}

// ---------- walk mode (first person) ----------
const walk = { on: false, yaw: 0, pitch: 0, keys: new Set(), eye: 64 };

function enterWalk() {
  if (walk.on || opts.blueprint) return;
  tween = null;
  walk.on = true;
  controls.enabled = false;
  const start = viewPresets().eye;
  camera.position.copy(start.pos).setY(walk.eye * IN);
  const dir = start.target.clone().sub(start.pos);
  walk.yaw = Math.atan2(-dir.x, -dir.z);
  walk.pitch = -0.12;
  document.body.classList.add('walking');
  $('#walk-btn').classList.add('active');
  viewName = 'walk';
  updateTitleBlock();
}

function exitWalk() {
  if (!walk.on) return;
  walk.on = false;
  controls.enabled = true;
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  controls.target.copy(camera.position).addScaledVector(dir, 1.2);
  controls.update();
  document.body.classList.remove('walking');
  $('#walk-btn').classList.remove('active');
}

function stepWalk(dt) {
  if (!walk.on) return;
  const k = walk.keys;
  const f = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
  const s = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
  const speed = (k.has('shift') ? 2.6 : 1.3) * dt;
  const fwd = new THREE.Vector3(-Math.sin(walk.yaw), 0, -Math.cos(walk.yaw));
  const right = new THREE.Vector3(Math.cos(walk.yaw), 0, -Math.sin(walk.yaw));
  camera.position.addScaledVector(fwd, f * speed).addScaledVector(right, s * speed);
  const fb = room.bounds.floor;
  const pad = 10; // inches
  camera.position.x = THREE.MathUtils.clamp(camera.position.x, (fb.x0 + pad) * IN, (fb.x1 - pad) * IN);
  camera.position.z = THREE.MathUtils.clamp(camera.position.z, (fb.z0 + pad) * IN, (fb.z1 - pad) * IN);
  camera.position.y = walk.eye * IN;
  camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
}

const keyName = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase());
window.addEventListener('keydown', (e) => {
  if (e.target.closest('select, input')) return;
  if (measure.key(e)) return;
  if (e.key === 'Escape') { exitWalk(); select(null); return; }
  if (walk.on) { walk.keys.add(keyName(e)); if (e.key.startsWith('Arrow')) e.preventDefault(); }
});
window.addEventListener('keyup', (e) => walk.keys.delete(keyName(e)));
window.addEventListener('blur', () => walk.keys.clear());

// no long-press menu (copy / save image) anywhere except form controls
window.addEventListener('contextmenu', (e) => {
  if (!e.target.closest('select, input')) e.preventDefault();
});

// on-screen movement pad for touch screens
document.querySelectorAll('#walk-pad button').forEach((b) => {
  const key = b.dataset.key;
  const on = (e) => { e.preventDefault(); walk.keys.add(key); };
  const off = () => walk.keys.delete(key);
  b.addEventListener('pointerdown', on);
  b.addEventListener('pointerup', off);
  b.addEventListener('pointerleave', off);
  b.addEventListener('pointercancel', off);
});

// ---------- pointer: look (walk mode) and click-to-inspect ----------
let down = null;
renderer.domElement.addEventListener('pointerdown', (e) => {
  down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
});
window.addEventListener('pointermove', (e) => {
  if (!down) return;
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) down.moved = true;
  if (walk.on) {
    walk.yaw -= (e.clientX - down.lx) * 0.004;
    walk.pitch = THREE.MathUtils.clamp(walk.pitch - (e.clientY - down.ly) * 0.004, -1.4, 1.4);
  }
  down.lx = e.clientX;
  down.ly = e.clientY;
});
window.addEventListener('pointerup', (e) => {
  if (down && !down.moved && e.target === renderer.domElement) { if (measure.on) measure.click(e.clientX, e.clientY, e); else pick(e.clientX, e.clientY); }
  down = null;
});

// the blueprint's Measure tool
const measure = createMeasure({
  canvas: renderer.domElement, layer: viewport, ortho,
  get: () => ({ on: opts.blueprint, room, sheet, view: $('#room-select').value }),
  ui: { button: $('#measure-btn'), bar: $('#measure-bar'), undo: $('#measure-undo'), clear: $('#measure-clear'), straight: $('#measure-straight'), status: $('#measure-status') },
  onToggle: (on) => { if (on) select(null); },
});

const raycaster = new THREE.Raycaster();
// where a click falls on a section or detail sheet, in the drawing's inches
const onPaper = (cx, cy) => { const p = new THREE.Vector3((cx / window.innerWidth) * 2 - 1, 1 - (cy / window.innerHeight) * 2, 0).unproject(ortho).divideScalar(IN); return onSection() ? p : { x: p.x, y: -p.z }; };
const bubbleAt = (cx, cy) => { if (!opts.blueprint) return undefined; const p = onPaper(cx, cy); return room?.drawn?.userData.spots?.find((s) => Math.hypot(s.x - p.x, s.y - p.y) < s.r + 2); };
// a bubble was clicked: show the sheet it points to, close in on the same letter there
function openBubble(cx, cy) {
  const from = bubbleAt(cx, cy);
  if (!from) return;
  setSheet(from.to);
  const s = room.drawn?.userData.spots.find((q) => q.letter === from.letter);
  if (!s || !from.to.startsWith('details')) return;
  const f = freeWindow(), c = room.drawn.userData.cells.find((q) => s.x > q.x0 && s.x < q.x1 && s.y > q.y0 && s.y < q.y1), wide = (c ? c.x1 - c.x0 : 278) + 7, tall = 235, k = Math.max(wide / (f.x1 - f.x0), tall / (f.y1 - f.y0)); // inches a pixel
  const x = s.x - 14 + wide / 2 + (f.W / 2 - (f.x0 + f.x1) / 2) * k, y = s.y + 14 - tall / 2 + ((f.y0 + f.y1) / 2 - f.H / 2) * k;
  ortho.position.x = controls.target.x = x * IN; ortho.position.y = controls.target.y = y * IN;
  ortho.zoom = (ortho.top - ortho.bottom) / IN / f.H / k;
  ortho.updateProjectionMatrix(); controls.update();
}
function visibleInScene(o) {
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}
function pick(cx, cy) {
  if (!room) return;
  if (onSection() || bubbleAt(cx, cy)) return openBubble(cx, cy);
  const ndc = new THREE.Vector2((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const p = new THREE.Vector3();
  const shown = (h) => !room.clip || insideClip(room.clip, p.copy(h.point).divideScalar(IN), 0);
  // x-ray layers (plumbing, wiring) are drawn through walls, so they win the click when shown
  const layers = [room.plumbing, room.wiring, room.hvac].filter((l) => l?.visible);
  const xray = layers.length ? raycaster.intersectObjects(layers, true).find((h) => shown(h)) : null;
  const hit = xray || raycaster.intersectObject(room.root, true).find((h) => visibleInScene(h.object) && !h.object.material?.transparent && shown(h));
  let o = hit?.object;
  while (o && !o.userData.info) o = o.parent;
  select(o || null);
}

function select(obj) {
  selected = obj;
  applyLabelVisibility();
  const panel = $('#info');
  if (!obj) {
    highlight.visible = false;
    panel.hidden = true;
    return;
  }
  highlight.setFromObject(obj);
  highlight.visible = true;
  const i = obj.userData.info;
  const rows = [];
  const row = (k, v) => v !== undefined && v !== null && rows.push(`<dt>${k}</dt><dd>${v}</dd>`);
  row('Type', i.type);
  row('Plan code', i.code);
  if (i.wall) row('On wall', `${i.wall[0].toUpperCase()}${i.wall.slice(1)}`);
  if (i.start !== undefined && i.wall) row('Starts at', `${fmtFtIn(i.start)} from the wall's left corner`);
  else if (i.start !== undefined) row('Starts at', fmtFtIn(i.start));
  row('Length', i.length !== undefined ? fmtFtIn(i.length) : undefined);
  row('Width', i.width !== undefined ? fmtFtIn(i.width) : undefined);
  row('Height', i.height !== undefined ? fmtFtIn(i.height) : undefined);
  row('Depth', i.depth !== undefined ? fmtFtIn(i.depth) : undefined);
  row('Bottom at', i.bottom !== undefined ? `${fmtIn(i.bottom)} above floor` : undefined);
  row('Fronts', i.fronts);
  $('#info-title').textContent = i.id;
  $('#info-body').innerHTML = `<dl>${rows.join('')}</dl>${i.notes ? `<p class="note">${i.notes}</p>` : ''}${materialsHtml(withBrand(i))}`;
  panel.hidden = false;
}
$('#info-close').addEventListener('click', () => select(null));

// Materials list for the info panel: keys from rooms/materials.js, or objects written in place.
const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function materialsHtml(list) {
  if (!list?.length) return '';
  const parts = list.map((m) => {
    const mat = typeof m === 'string' ? MATERIALS[m] || { name: m, Note: 'Not found in rooms/materials.js' } : m;
    const { name, ...attrs } = mat;
    const rows = Object.entries(attrs).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    return `<div class="material"><h4>${esc(name || 'Material')}</h4><dl>${rows}</dl></div>`;
  });
  return `<section class="materials"><h3>Materials</h3>${parts.join('')}</section>`;
}

// ---------- compass (heads-up display) ----------
// Turns so its N points at true north on screen, from any camera (orbit, top down, walk).
const compass = { rose: $('#compass .rose'), letters: [...document.querySelectorAll('#compass .letter')], heading: $('#compass .heading'), angle: null };
const NORTH = trueVec('north'), EAST = trueVec('east');
function updateCompass() {
  camera.updateMatrixWorld();
  const e = camera.matrixWorld.elements;
  const rx = e[0], rz = e[2]; // camera's right vector on the ground (the camera never rolls)
  const len = Math.hypot(rx, rz) || 1;
  const r = [rx / len, rz / len], h = [r[1], -r[0]]; // h = the way the camera faces, on the ground
  const angle = THREE.MathUtils.radToDeg(Math.atan2(NORTH[0] * r[0] + NORTH[1] * r[1], NORTH[0] * h[0] + NORTH[1] * h[1])) - (onSection() && sheet === 'sectionB' ? 90 : 0); // (that sheet looks east, whichever way it is laid out)
  if (compass.angle !== null && Math.abs(angle - compass.angle) < 0.2) return;
  compass.angle = angle;
  compass.rose.setAttribute('transform', `rotate(${angle.toFixed(1)})`);
  for (const l of compass.letters) l.setAttribute('transform', `rotate(${(-angle).toFixed(1)} ${l.getAttribute('x')} ${l.getAttribute('y')})`);
  const bearing = (THREE.MathUtils.radToDeg(Math.atan2(h[0] * EAST[0] + h[1] * EAST[1], h[0] * NORTH[0] + h[1] * NORTH[1])) + 360 + (onSection() && sheet === 'sectionB' ? 90 : 0)) % 360;
  compass.heading.textContent = `Facing ${POINTS[Math.round(bearing / 45) % 8]} · ${Math.round(bearing) % 360}°`;
}

// ---------- cutaway walls & ceiling ----------
const camIn = new THREE.Vector3();
const tmp = new THREE.Vector3();
function updateVisibility() {
  if (!room) return;
  camIn.copy(camera.position).divideScalar(IN);
  const bare = opts.framing && room.framing;
  if (opts.blueprint) {
    // 2D sheets: every wall stands; the floor plan is cut below the ceiling and roof
    for (const w of room.walls) w.group.visible = true;
    room.ceiling.visible = opts.ceiling && !bare && sheet !== 'plan';
    if (room.ceilingUpper) room.ceilingUpper.visible = opts.ceiling && !bare && !PLANS.includes(sheet);
    if (room.roof) room.roof.group.visible = opts.roof && !bare && !PLANS.includes(sheet);
    return;
  }
  for (const w of room.walls) {
    const outside = tmp.copy(camIn).sub(w.center).dot(w.normal) < -2;
    w.group.visible = !(opts.cutaway && outside);
  }
  room.ceiling.visible = opts.ceiling && !bare && camIn.y < (room.ceilingTop ?? room.bounds.H);
  if (room.ceilingUpper) room.ceilingUpper.visible = opts.ceiling && !bare && camIn.y < room.ceilingUpperTop;
  // the roof shows from outside: always with walls up, or from below the ridge when cutting away
  const r = room.roof;
  if (r) {
    const inside = camIn.y < r.top && r.footprint.some(([x0, z0, x1, z1]) => camIn.x > x0 && camIn.x < x1 && camIn.z > z0 && camIn.z < z1);
    r.group.visible = opts.roof && !bare && !inside && (!opts.cutaway || camIn.y < r.top);
  }
}
// Framing on: studs, trusses and the deck framing show; drywall, siding, ceilings and the
// roofing hide (updateVisibility keeps the ceiling and roof off)
function showFraming() {
  if (!room?.framing) return;
  for (const l of room.framing.layers) l.visible = opts.framing;
  for (const f of room.framing.finish) f.visible = !opts.framing;
  if (room.plan) room.plan.caps.visible = !opts.framing; // the plan's hatched walls would hide the studs
}
function setCutaway(on) {
  opts.cutaway = on;
  $('#t-cutaway').checked = on;
}

// Labels stay hidden until their piece is clicked (or "All labels" is ticked). A label
// belongs to the nearest clickable thing it hangs from, or the one it names as its owner.
function labelOwner(l) {
  if (l.userData.owner) return l.userData.owner;
  for (let o = l.parent; o; o = o.parent) if (o.userData.info) return o;
  return null;
}
// On blueprint sheets the drawing's own labels show too: room names and sizes and the
// dimensions on the floor plan, the dimensions on the roof plan.
function onSheet(l) {
  if (!opts.blueprint) return false;
  const c = l.element.classList;
  const two = l.userData.level === 2;
  // the second floor plan: its own rooms and stair, and the building's dimensions
  return (sheet === 'plan' && !two && (c.contains('room') || c.contains('dimension'))) || (sheet === 'plan2' && (two ? c.contains('room') || c.contains('dimension') : c.contains('dimension') && !c.contains('stair')))
    || (sheet === 'roof' && !two && c.contains('dimension'));
}
function applyLabelVisibility() {
  if (!room) return;
  // "Room name" off hides the room boxes (name and size) everywhere, even with All labels on
  if (room.dimensions) room.dimensions.visible = opts.dimensions && !opts.blueprint; // (the blueprint sheets have their own)
  // "Dimensions" off hides the dimension lines and their figures (not the stair's UP / DN)
  // on a blueprint the room names, stair arrows and dimensions are lettered on the drawing (js/planDims.js)
  const hidden = (c) => (opts.blueprint && (c.contains('room') || c.contains('dimension'))) || (!opts.roomNames && c.contains('room')) || (!opts.dimensions && c.contains('dimension') && !c.contains('stair'));
  // version labels (side by side) always show
  for (const l of room.labels) l.visible = !l.userData.outside && (l.element.classList.contains('version') || (l.element.classList.contains('ins') && !opts.blueprint && !partsOff.has('labels') && !partsOff.has(l.userData.part)) || (l.element.classList.contains('crawl') && opts.plumbing && !(opts.blueprint && PLANS.includes(sheet))) || (l.element.classList.contains('heat') && opts.hvac)
    || (!hidden(l.element.classList) && (opts.dims || onSheet(l) || (selected !== null && labelOwner(l) === selected))));
}

// ---------- front / side ----------
// Plan side the front of the building faces: `front` in the config (default south).
const PLAN_OUT = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
const frontSide = () => (PLAN_OUT[room?.cfg.front] ? room.cfg.front : 'south');
const RIGHT_OF = { south: 'east', east: 'north', north: 'west', west: 'south' }; // facing the front, its right-hand side
const OPPOSITE = { north: 'south', south: 'north', east: 'west', west: 'east' };

// ---------- blueprint ----------
// Blueprint on: the model becomes a set of flat 2D drawings, as on a printed blueprint:
// white lines on blueprint-blue grid paper, seen through an orthographic camera (no
// perspective) that only pans and zooms. Sheets:
//  • Floor plan: a horizontal section cut CUT inches above the floor, seen from above. What
//    the cut passes through is outlined and the walls hatched; doors show their swing; the
//    roof's edge is dashed. Room names, sizes and dimensions are labelled.
//  • Roof plan: the building seen from straight above.
//  • Front, Back, Left, Right: elevations square on to each side (left and right as you
//    face the front), with a ground line. In a single room's view they are interior
//    elevations: cut through the middle of the room, looking at the far wall. Dimensions adds
//    wall, ceiling and total heights beside them (js/elevationDims.js).
//  • Section A and B (a config with `sections`): the house cut west to east and north to south,
//    drawn on their own with the model hidden, always dimensioned (js/sectionDrawing.js).
//    Details 1 and 2: the enlarged details their lettered bubbles point to; a click on a
//    bubble goes to its detail, and on a detail's own bubble back to the section.
// Every surface is filled flat in the paper colour, so lines behind it stay hidden, and
// each mesh shows its edge lines (js/blueprint.js). Glass gets no fill. The plumbing and
// wiring layers keep their colours. Lines are made the first time they are needed and kept.
const BLUEPRINT = { paper: '#1d4e89', line: '#eef4ff', highlight: '#ffd84a' };
const DEFAULT_HIGHLIGHT = highlight.material.color.getHex();
const CUT = 48; // floor plan cut height, inches above the floor
const PLANS = ['plan', 'plan2']; // first and second floor plans
const planFloor = (name) => (name === 'plan2' ? room?.cfg.upper?.floor ?? 0 : 0);
const ELEVATIONS = ['front', 'back', 'left', 'right'];
const SECTIONS = ['sectionA', 'sectionB', 'details1', 'details2', 'site', 'septic']; // drawings of their own, not views of the model
const onSite = (s) => s === 'site' || s === 'septic'; // (the same land for every version)
const onSection = () => opts.blueprint && SECTIONS.includes(sheet);
let sheet = 'plan'; // the blueprint sheet showing (kept when blueprint is switched off and on)
const sheetSide = (name) => { const f = frontSide(); return { front: f, back: OPPOSITE[f], right: RIGHT_OF[f], left: OPPOSITE[RIGHT_OF[f]] }[name]; };

// This room's blueprint materials. Fills (by the side of the material they replace) and
// edge lines take the sheet's cut (setCut); section lines and the plan's own drawing don't.
function blueprintMaterials(r) {
  if (r.bp) return r.bp;
  const base = r.clipPlanes || null, fills = {};
  const bp = (r.bp = { planes: base, cutMats: [] });
  const track = (m) => (bp.cutMats.push(m), m);
  bp.line = track(new THREE.LineBasicMaterial({ color: BLUEPRINT.line, toneMapped: false, clippingPlanes: base }));
  bp.soft = track(new THREE.LineBasicMaterial({ color: BLUEPRINT.line, transparent: true, opacity: 0.3, toneMapped: false, clippingPlanes: base }));
  bp.section = new THREE.LineBasicMaterial({ color: BLUEPRINT.line, toneMapped: false, clippingPlanes: base });
  bp.fill = (src) => (fills[src.transparent ? 'glass' : src.side] ??= track(src.transparent
    ? new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, clippingPlanes: bp.planes })
    : new THREE.MeshBasicMaterial({ color: BLUEPRINT.paper, toneMapped: false, side: src.side, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, clippingPlanes: bp.planes })));
  return bp;
}
// the sheet's cut (a THREE.Plane, world units) on top of the room's own clipping, or none
function setCut(plane) {
  const bp = room?.bp;
  if (!bp) return;
  const base = room.clipPlanes || [], planes = plane ? [...base, plane] : base;
  bp.planes = planes.length ? planes : null;
  for (const m of bp.cutMats) { m.clippingPlanes = bp.planes; m.needsUpdate = true; }
}
const roomOnly = () => !!(room.clip && !room.level); // a single room, not a whole floor
const blueprintSkip = () => [room.plumbing, room.wiring, room.hvac, room.plan?.group, room.plan2?.group, room.gradeLine, room.drawn].filter(Boolean);

function applyBlueprint() {
  const on = opts.blueprint;
  document.body.classList.toggle('blueprint', on);
  highlight.material.color.set(on ? BLUEPRINT.highlight : DEFAULT_HIGHLIGHT);
  applyLook();
  if (!room) return;
  if (!on) clearDrawn();
  const bp = on && blueprintMaterials(room);
  const skip = blueprintSkip();
  // (planting and the rest of the site in a lighter line than the building)
  if (on) for (const top of [room.root, room.env]) if (top) addBlueprintLines(top, { material: top === room.env ? bp.soft : bp.line, skip }); // only meshes without lines yet
  const paint = (m) => {
    const d = m.userData;
    if (on) {
      d.bpOriginal ??= m.material;
      m.material = Array.isArray(d.bpOriginal) ? d.bpOriginal.map((x) => bp.fill(x)) : bp.fill(d.bpOriginal);
      if (d.bpLines) d.bpLines.visible = true;
    } else if (d.bpOriginal) {
      m.material = d.bpOriginal;
      if (d.bpLines) d.bpLines.visible = false;
    }
  };
  const visit = (o) => {
    if (skip.includes(o)) return;
    if (o.isMesh) paint(o);
    for (const c of [...o.children]) visit(c);
  };
  for (const top of [room.root, room.env]) if (top) visit(top);

  if (on) {
    exitWalk();
    if (camera !== ortho) {
      useCamera(ortho);
      controls.enableRotate = false; // 2D: pan and zoom only
      controls.zoomToCursor = true; // zoom in on what is under the pointer (or the pinch)
      controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
      controls.touches.ONE = THREE.TOUCH.PAN;
    }
    setSheet(sheet);
  } else if (camera !== persp) {
    useCamera(persp);
    controls.enableRotate = true;
    controls.zoomToCursor = false;
    controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    controls.touches.ONE = THREE.TOUCH.ROTATE;
    setCut(null);
    showSheetLayers();
    applyLabelVisibility();
    setView('overview', false);
  }
  if (!on) measure.show();
}

function useCamera(c) {
  camera = c;
  controls.object = c;
}
// the flat camera's frame: `half` = half the height of the view, world units
function frameOrtho(half) {
  ortho.userData.half = half;
  const a = window.innerWidth / window.innerHeight;
  Object.assign(ortho, { left: -half * a, right: half * a, top: half, bottom: -half, zoom: 1 });
  ortho.updateProjectionMatrix();
}

// The floor plan's extra drawing (made the first time the plan is shown): section lines
// where the cut passes through things, hatched walls, door swings and the roof outline.
function ensurePlan(name = 'plan') {
  if (room[name]) return;
  const bp = blueprintMaterials(room), y0 = planFloor(name);
  addSectionLines(room.root, { material: bp.section, skip: blueprintSkip(), y: y0 + CUT, key: name === 'plan2' ? 'bpSection2' : 'bpSection' });
  const roofGeometry = room.cfg.roof?.pitch && !roomOnly() ? gableGeometry(room.cfg.roof) : null;
  const level = name === 'plan2' ? room.cfg.upper : room.cfg;
  const draw = (cfg, lvl, x) => {
    const rg = roofGeometry && cfg.roof && { ...gableGeometry(cfg.roof), roof: cfg.roof };
    const d = planDrawing(lvl, { cut: CUT, paper: BLUEPRINT.paper, line: BLUEPRINT.line, clippingPlanes: room.clipPlanes || null, roofGeometry: rg });
    d.group.position.set(x, y0, 0);
    return d;
  };
  const parts = [draw(room.cfg, level, 0)];
  // the other houses of a side-by-side view get their own plan drawings, moved over
  const tws = room.cfg.twins || (room.cfg.twin ? [room.cfg.twin] : []);
  if (!room.clip) tws.forEach((tw, i) => parts.push(draw(tw.config, name === 'plan2' ? tw.config.upper : tw.config, room.twinOffsets[i])));
  const group = new THREE.Group();
  for (const d of parts) group.add(d.group);
  room[name] = { group, caps: { set visible(v) { for (const d of parts) d.caps.visible = v; } } };
  room.root.add(group);
}
// A ground line for the elevations, set across the view in front of the building by setSheet.
function ensureGradeLine() {
  if (room.gradeLine) return room.gradeLine;
  room.gradeLine = new THREE.LineSegments(new THREE.BufferGeometry(), blueprintMaterials(room).section);
  room.gradeLine.raycast = () => {};
  room.root.add(room.gradeLine);
  return room.gradeLine;
}
// The height dimensions on an elevation (the Dimensions checkbox): js/elevationDims.js draws
// them to the right of the building, or of each house when several stand side by side.
// Looking at the gable ends (Left and Right), each roof's slope is marked too, with or without
// the dimensions. Returns how the sheet opens with dimensions on: the scale (inches per pixel) and what falls in the
// middle of the screen, so everything is clear of the control panel and the title block.
function layoutHeights(side, f, grade, top) {
  const cfg = room.cfg, d = PLAN_OUT[side], beside = RIGHT_OF[side], r = PLAN_OUT[beside], sign = r[0] || r[1];
  const twins = room.twinOffsets || [];
  const along = (x, z) => (r[0] ? x : z) * sign; // position along the view, left to right
  const e0 = Math.min(along(f.x0, f.z0), along(f.x1, f.z1)), e1 = Math.max(along(f.x0, f.z0), along(f.x1, f.z1));
  const past = sticksOut;
  const sets = [];
  const k = roomOnly() ? 0.6 : 1;
  if (roomOnly()) sets.push({ at: e1, k, ...roomHeights(cfg, room.floor === 2, ROOMS.find((e) => e.id === $('#room-select').value)?.focus) });
  else if (['crawl', 1, 2].includes(room.level)) sets.push({ at: e1 + (room.level === 2 ? past(cfg, beside) : 0), ...floorHeights(cfg, room.level, side, beside) });
  else {
    // several houses: every one from the front or back (without the names, for want of room
    // between them); from the side just the nearest
    const homes = [[cfg, 0], ...twins.map((o, i) => [(cfg.twins || [cfg.twin])[i].config, o])], several = homes.length > 1;
    for (const [c, o] of !several || !d[0] ? homes : [d[0] > 0 ? homes.at(-1) : homes[0]]) {
      const g = c.footprint, x = r[0] > 0 ? Math.max(...g.map((q) => q[2])) + o : -(Math.min(...g.map((q) => q[0])) + o);
      sets.push({ at: (d[0] ? e1 : x) + past(c, beside), lift: grade - (c.grade ?? 0), ...buildingHeights(c, side, beside), names: !several || !!d[0] });
    }
  }
  // the nearest house's slopes, looking square on to its gable ends
  const slopes = [];
  if (!roomOnly() && !['crawl', 1].includes(room.level)) {
    const i = d[0] > 0 ? twins.length : 0, c = i ? (cfg.twins || [cfg.twin])[i - 1].config : cfg;
    if (c.roof && (c.roof.ridge !== 'z') === !!d[0]) slopes.push(...roofSlopes(c, !room.level && opts.awnings).map((s) => ({ ...s, u: s.v * sign, up: s.up * sign, y: s.y + grade - (room.level === 2 ? grade : c.grade ?? 0) })));
  }
  if (!opts.dimensions) sets.length = 0;
  const dims = sets.some((s) => s.cols.length);
  if (!dims && !slopes.length) return null;
  // (from the side, every house of a row shows behind the nearest one)
  top = Math.max(top, ...twins.map((o, i) => (cfg.twins || [cfg.twin])[i].config).map((c) => gableGeometry(c.roof).ridgeY + grade - (c.grade ?? 0)), ...sets.flatMap((s) => s.cols.flat(2).map((y) => y + (s.lift || 0))));
  if (dims && !roomOnly()) grade -= 38; // room under the ground for the figure of a short dimension there
  const out = (d[0] ? (d[0] > 0 ? f.x1 : -f.x0) : d[1] > 0 ? f.z1 : -f.z0) + 240;
  const at = (u, y, front) => (d[0] ? new THREE.Vector3((out + front) * d[0], y, u * sign) : new THREE.Vector3(u * sign, y, (out + front) * d[1]));
  room.drawn = drawDims(sets, { at, turn: Math.atan2(d[0], d[1]), colors: BLUEPRINT, k, slopes });
  room.root.add(room.drawn);
  if (!dims && room.level !== 2) return null; // (the second floor on its own is framed up to its gable)
  const { W, H, x0, y0, y1 } = freeWindow();
  const left = e0 - (roomOnly() ? 0 : past(cfg, OPPOSITE[beside])), right = Math.max(e1 + past(cfg, beside), ...sets.map((s) => s.at + dimsWidth(s, s.names ?? true))), span = right - left;
  const s = Math.max(span / Math.max(120, W - x0 - 16), (top - grade + 16) / (y1 - y0));
  const start = x0 + Math.max(0, (W - x0 - 12 - span / s) / 2);
  return { s, across: (left + (W / 2 - start) * s) * sign, y: (grade + top) / 2 + ((y0 + y1) / 2 - H / 2) * s };
}
const zoomedIn = () => Math.abs(ortho.zoom - 1) > 0.02;
// What a house's roof overhangs, porch roofs and canopies stick out past its walls on a side.
function sticksOut(c, s) {
  if (roomOnly()) return 0;
  const gable = (s === 'east' || s === 'west') === (c.roof?.ridge !== 'z');
  return Math.max(gable ? c.roof?.rake ?? 0 : c.roof?.[s === 'north' ? 'overhangNorth' : 'overhangSouth'] ?? c.roof?.overhang ?? 0, ...(c.fixtures || []).filter((x) => x.kind === 'awning' && x.facing === s).map((x) => x.depth + 6));
}
// The free part of the window for a sheet, clear of the control panel and the title block.
function freeWindow() {
  const narrow = window.innerWidth <= 640, hud = $('#hud').getBoundingClientRect(), tb = $('#title-block').getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
  let x0 = narrow ? 8 : hud.right + 12, y0 = narrow ? hud.bottom + 12 : 16, y1 = (tb.height ? tb.top : H) - 16;
  if (y1 - y0 < 120) { y0 = 16; y1 = H - 16; }
  return { W, H, x0, x1: W - 12, y0, y1 };
}
// A plan sheet's own lettering: dimensions (the Dimensions checkbox) and the room names and
// stair arrows (Room name). Returns how the sheet opens with dimensions on, or null.
function layoutPlan(name, y) {
  const cfg = room.cfg, twins = (cfg.twins || (cfg.twin ? [cfg.twin] : [])).map((t) => t.config), sets = [], words = [];
  const homes = [[cfg, 0], ...(room.twinOffsets || []).map((o, i) => [twins[i], o])], level = (c) => (name === 'plan2' ? c.upper : c);
  if (opts.dimensions && roomOnly()) {
    const r = roomStrings(level(cfg), ROOMS.find((e) => e.id === $('#room-select').value)?.focus), f = room.bounds.floor;
    if (r) sets.push({ ...r, clear: { north: r.box.z0 - f.z0, south: f.z1 - r.box.z1, west: r.box.x0 - f.x0, east: f.x1 - r.box.x1 } });
  } else if (opts.dimensions) for (const [c, dx] of homes) {
    if (!level(c)?.walls || (name === 'roof' && !c.roof)) continue;
    const clear = Object.fromEntries(Object.keys(PLAN_OUT).map((s) => [s, room.level === 'crawl' ? 0 : sticksOut(c, s)]));
    if (name === 'roof') { const r = roofStrings(c); sets.push({ ...r, dx, clear: { north: Math.max(0, clear.north - (c.roof.z0 - r.box.z0)), west: Math.max(0, clear.west - (c.roof.x0 - r.box.x0)) } }); continue; }
    if (room.level === 'crawl') { sets.push({ ...crawlStrings(c), dx, clear, note: `DIMENSIONS TO OUTSIDE FACE OF BLOCK AND CENTERS OF ${c.slabWork ? 'DRAINS' : 'POSTS AND GIRDERS'}` }); continue; }
    const floor = floorStrings(level(c));
    sets.push({ ...(name === 'plan' && homes.length === 1 && opts.awnings ? withPorch(floor, c) : floor), dx, clear, note: homes.length > 1 ? null : `DIMENSIONS TO OUTSIDE FACE OF ${name === 'plan' ? 'BLOCK' : 'WALLS'}${name === 'plan' && c.palette.exteriorFoam ? ' (BEFORE FOAM AND FACING)' : ''}, EDGES OF OPENINGS, WALL FACES AND CENTERS OF INSIDE WALLS` });
  }
  const p = new THREE.Vector3();
  if (name !== 'roof') for (const l of room.labels) {
    const c = l.element.classList, stair = c.contains('stair'), drain = c.contains('crawl');
    if (drain ? !opts.plumbing : room.level === 'crawl' || l.userData.outside || !(stair || (c.contains('room') && opts.roomNames)) || (l.userData.level === 2) !== (name === 'plan2')) continue;
    l.getWorldPosition(p).divideScalar(IN);
    words.push(planWords(l.element, p.x, p.z));
  }
  // the porch's name and the size of its floor
  if (name === 'plan' && opts.roomNames && !roomOnly() && !twins.length && room.level !== 'crawl') for (const q of (cfg.stoneSteps || []).filter((q) => q.box && /porch/i.test(q.id))) {
    const [a, b, c, d] = q.box;
    words.push({ x: (a + c) / 2, z: b + 46, lines: roomLines('Covered porch', `${fmtFt(c - a)} × ${fmtFt(d - b)}`) });
  }
  if (!sets.length && !words.length) return null;
  const { group, area } = drawPlan(sets, words, { colors: BLUEPRINT, y, k: roomOnly() ? 0.6 : 1 });
  // how each wall on this floor is built up, beside the plan (a house with section drawings)
  if (sets.length && cfg.sections && !roomOnly() && !twins.length && name !== 'roof' && room.level !== 'crawl') {
    const d = planDetails(cfg, name === 'plan2' ? [['U', [350, 4], [350, 32]], ['V', [275, 156], [262, 178]], ['W', [153, 193], [181, 172]]] : [['T', [174, 233], [172, 204]], ['V', [153, 128], [181, 128]], ...(cfg.fixtures.some((f) => f.id === 'Bath 1 east wall, thick end') ? [['Y', [111, 221], [111, 262]]] : [])], BLUEPRINT, { x: area.x1 + 34, y, z: area.z0 + 20 });
    group.add(...d.groups);
    Object.assign(group.userData, d.groups[0].userData); // its bubbles, and what can be measured
    area.x1 = d.area.x1; area.z1 = Math.max(area.z1, d.area.z1);
  }
  room.drawn = group;
  room.root.add(group);
  if (!sets.length) return null;
  const { W, H, x0, x1, y0, y1 } = freeWindow(), s = Math.max((area.x1 - area.x0) / (x1 - x0), (area.z1 - area.z0) / (y1 - y0));
  return { s, x: (area.x0 + area.x1) / 2 + (W / 2 - (x0 + x1) / 2) * s, z: (area.z0 + area.z1) / 2 + (H / 2 - (y0 + y1) / 2) * s };
}
function clearDrawn() {
  if (room?.drawn) disposeDims(room.drawn);
  if (room) room.drawn = null;
}
// what shows on the current sheet beyond the model itself
function showSheetLayers() {
  room.root.visible = !onSection(); // (a section is a drawing of its own)
  if (room.env) room.env.visible = opts.env && !onSection();
  const plan = opts.blueprint && PLANS.includes(sheet);
  for (const l of room.labels) if (l.userData.heights) l.position.y = l.userData.heights[opts.blueprint && ['left', 'right'].includes(sheet) ? 1 : 0];
  for (const name of PLANS) {
    if (!room[name]) continue;
    room[name].group.visible = opts.blueprint && sheet === name;
    room[name].caps.visible = !opts.framing;
  }
  room.root.traverse((o) => {
    if (o.userData.bpSection) o.userData.bpSection.visible = opts.blueprint && sheet === 'plan';
    if (o.userData.bpSection2) o.userData.bpSection2.visible = opts.blueprint && sheet === 'plan2';
    if (o.name === 'door leaf') o.visible = !plan; // the plan draws it open, with its swing
  });
  if (room.gradeLine) room.gradeLine.visible = opts.blueprint && !roomOnly() && ELEVATIONS.includes(sheet);
}

// `keep`: redraw the sheet without moving the view
function setSheet(name, keep = false) {
  if (!room) return;
  const was = keep && { pos: ortho.position.clone(), target: controls.target.clone(), half: ortho.userData.half, zoom: ortho.zoom };
  sheet = name;
  viewName = name;
  document.body.classList.toggle('on-details', name.startsWith('details') || onSite(name)); // (the details face no one way, and the site's drawings have their own compasses)
  tween = null;
  document.querySelectorAll('[data-sheet]').forEach((b) => b.classList.toggle('active', b.dataset.sheet === name));
  const { H, floor: f } = room.bounds;
  const fw = f.x1 - f.x0, fd = f.z1 - f.z0, cx = f.x0 + fw / 2, cz = f.z0 + fd / 2;
  const grade = roomOnly() ? 0 : room.cfg.grade ?? 0, top = room.roof?.top ?? (room.bounds.y0 || 0) + H;
  const aspect = window.innerWidth / window.innerHeight, m = roomOnly() ? 24 : 66;
  let pos, target, half, cut = null;
  clearDrawn();
  updateTitleBlock(); // (the layout below keeps clear of it)
  if (SECTIONS.includes(name)) {
    const z = 600, { group, area: a } = name === 'site' ? drawSite(BLUEPRINT, z) : name === 'septic' ? drawSeptic(BLUEPRINT, z) : drawSection(room.cfg, name, BLUEPRINT, z), fit = (q) => ({ ...q, s: Math.max((a.x1 - a.x0) / (q.x1 - q.x0), (a.y1 - a.y0) / (q.y1 - q.y0)) }), q = freeWindow();
    // above the title block, or the full height beside it, whichever shows it bigger
    const { W, H, x0, x1, y0, y1, s } = [fit(q), fit({ ...q, y1: q.H - 12, x1: $('#title-block').getBoundingClientRect().left - 12 })].filter((r) => r.s > 0).sort((m, n) => m.s - n.s)[0];
    group.scale.setScalar(IN);
    scene.add((room.drawn = group));
    const x = (a.x0 + a.x1) / 2 + (W / 2 - (x0 + x1) / 2) * s, y = (a.y0 + a.y1) / 2 + ((y0 + y1) / 2 - H / 2) * s;
    target = [x, y, z];
    pos = [x, y, z + 400];
    half = (s * H) / 2 / 1.08;
  } else if (PLANS.includes(name) || name === 'roof') {
    target = [cx, planFloor(name), cz];
    pos = [cx, top + 400, cz + 0.01]; // straight down, plan north up the screen
    half = Math.max(fd / 2 + m, (fw / 2 + m) / aspect);
    if (PLANS.includes(name)) {
      ensurePlan(name);
      cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), (planFloor(name) + CUT) * IN); // keep what is below the cut
    }
    room.root.updateMatrixWorld(true);
    const L = layoutPlan(name, planFloor(name) + 1);
    if (L) {
      target = [L.x, target[1], L.z];
      pos = [L.x, pos[1], L.z + 0.01];
      half = (L.s * window.innerHeight) / 2 / 1.08;
    }
  } else {
    const d = PLAN_OUT[sheetSide(name)], wide = d[0] ? fd : fw, deep = d[0] ? fw : fd, cy = (grade + top) / 2;
    target = [cx, cy, cz];
    pos = [cx + d[0] * (deep / 2 + 400), cy, cz + d[1] * (deep / 2 + 400)];
    half = Math.max((top - grade) / 2 + 24, (wide / 2 + 24) / aspect);
    // a single room: an interior elevation, cut through the middle of the room (keep the far half)
    if (roomOnly()) cut = new THREE.Plane(new THREE.Vector3(-d[0], 0, -d[1]), (d[0] * cx + d[1] * cz) * IN);
    else {
      const gl = ensureGradeLine();
      // the ground along the wall that faces us, for each house: level, or up and over its bank
      const at = d[0] || d[1] > 0 ? (d[0] < 0 || d[1] < 0 ? 0 : d[0] ? f.x1 : f.z1) : f.z0, out = (d[0] ? cx : cz) + (d[0] || d[1]) * (deep / 2 + 230), pts = [];
      const homes = d[0] ? [[room.cfg, 0]] : [[room.cfg, 0], ...(room.twinOffsets || []).map((o, i) => [(room.cfg.twins || [room.cfg.twin])[i].config, o])];
      const hills = homes.filter(([c]) => c.grading), us = new Set([-3000, 3000]);
      for (const [c, o] of hills) { const g = c.grading, L = d[0] ? g.D : g.W; for (const [k, b] of d[0] ? [[-1, 'n'], [1, 's']] : [[-1, 'w'], [1, 'e']]) for (const q of [0, g.bench[b], g.toe[b]]) us.add(o + (k < 0 ? -g.out - q : L + g.out + q)); if (d[1] < 0) for (const x of [g.door[0], g.door[1]]) us.add(o + x - 0.01).add(o + x + 0.01); }
      const y = (u) => Math.max(grade, ...hills.map(([c, o]) => groundAt(c, d[0] ? at + d[0] * (c.grading.out + 0.1) : u - o, d[0] ? u : at + d[1] * (c.grading.out + 0.1)) - c.grade + grade));
      for (const u of [...us].sort((a, b) => a - b)) pts.push(d[0] ? new THREE.Vector3(out, y(u), u) : new THREE.Vector3(u, y(u), out));
      gl.geometry.dispose();
      gl.geometry = new THREE.BufferGeometry().setFromPoints(pts.slice(1).flatMap((p, i) => [pts[i], p]));
    }
    if (room.cfg.roof && room.cfg.upper && !$('#room-select').value.endsWith('-layers')) {
      const whole = !roomOnly() && !['crawl', 1].includes(room.level), lo = roomOnly() || room.level === 2 || room.level === 'crawl' ? room.bounds.y0 || 0 : grade;
      const L = layoutHeights(sheetSide(name), f, lo, whole ? Math.max(top, gableGeometry(room.cfg.roof).ridgeY) : (room.bounds.y0 || 0) + H);
      if (L) {
        target = d[0] ? [cx, L.y, L.across] : [L.across, L.y, cz];
        pos = [d[0] ? pos[0] : L.across, L.y, d[0] ? L.across : pos[2]];
        half = (L.s * window.innerHeight) / 2 / 1.08;
      }
    }
  }
  ortho.position.set(...pos).multiplyScalar(IN);
  controls.target.set(...target).multiplyScalar(IN);
  frameOrtho(half * 1.08 * IN);
  if (was) {
    ortho.position.copy(was.pos);
    controls.target.copy(was.target);
    frameOrtho(was.half);
    ortho.zoom = was.zoom;
    ortho.updateProjectionMatrix();
  }
  controls.update();
  setCut(cut);
  showSheetLayers();
  applyLabelVisibility();
  updateTitleBlock();
  measure.show();
}

// sky (or the blueprint paper behind the canvas), fog and the plain ground plate
const PLAIN_SKY = new THREE.Color('#e4e9ee'), SKY = new THREE.Color('#c9dced');
function applyBackdrop() {
  const env = !!(opts.env && room?.env);
  if (room?.ground) room.ground.visible = !env && !opts.blueprint;
  for (const g of room?.hills || []) g.visible = !env && !opts.blueprint;
  const real = realOn();
  // (single-room views keep the plain backdrop: from above, the sky photo is all distant land)
  scene.background = opts.blueprint ? null : real && !room?.clip ? realism.backdrop : env ? SKY : PLAIN_SKY;
  // (a bigger site pushes the haze further out)
  const k = Math.max(1, (room?.cfg.environment?.radius ?? 0) / 1600);
  scene.fog = env && !opts.blueprint ? new THREE.Fog(real ? HAZE : SKY, (real ? 45 : 35) * k, 80 * k) : null;
}

function sheetTitle(name) {
  if (name === 'plan' && room?.level === 'crawl') return room.cfg.slabWork ? 'Under the slab: trenches, drains and water lines' : 'Crawl space: floor framing and drains';
  if (name === 'plan') return `${room?.cfg.upper ? 'First floor' : 'Floor'} plan · cut at ${fmtFt(CUT)}`;
  if (name === 'plan2') return `Second floor plan · cut at ${fmtFt(CUT)}`;
  if (name === 'roof') return 'Roof plan';
  if (name === 'sectionA') return 'Section A · west to east, looking north';
  if (name === 'sectionB') return 'Section B · north to south, looking east';
  if (name === 'details1') return 'Details C to M · from Section B';
  if (name === 'site') return 'Site design · lots 59 and 75, from county maps';
  if (name === 'septic') return 'Septic · new sand mound, preliminary';
  if (name === 'details2') return 'Details N to Y · from Section A and the plans';
  const side = sheetSide(name);
  if (room?.clip && !room.level) return `Interior elevation · ${capDir(OPPOSITE[side])} wall`;
  return `${name[0].toUpperCase()}${name.slice(1)} elevation · ${capDir(side)}`;
}
function updateTitleBlock() {
  if (!opts.blueprint) return;
  const entry = ROOMS.find((r) => r.id === $('#room-select').value);
  $('#title-block .tb-name').textContent = $('.brand').textContent;
  $('#title-block .tb-sheet').textContent = entry?.name || '';
  $('#title-block .tb-view').textContent = sheetTitle(sheet);
  $('#title-block .tb-units').textContent = onSite(sheet) ? 'Feet' : 'Feet and inches';
  $('#title-block .tb-date').textContent = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}
// Graphic scale bar: a round number of feet about 120 pixels long at the current zoom.
let scaleKey = '';
function updateScaleBar() {
  if (!opts.blueprint || !camera.isOrthographicCamera) return;
  if (sheet.startsWith('details') || onSite(sheet)) { // each drawing has a scale of its own, under its title
    if (scaleKey !== 'details') { scaleKey = 'details'; $('#title-block .tb-bar').style.display = 'none'; $('#title-block .tb-scale-text').textContent = 'Under each title'; }
    return;
  }
  $('#title-block .tb-bar').style.display = '';
  const inPerPx = (ortho.top - ortho.bottom) / ortho.zoom / IN / renderer.domElement.clientHeight;
  const want = (120 * inPerPx) / 12;
  const ft = [1, 2, 4, 5, 10, 20, 25, 50, 100, 200].reduce((b, v) => (Math.abs(Math.log(v / want)) < Math.abs(Math.log(b / want)) ? v : b));
  const px = Math.round((ft * 12) / inPerPx), key = `${ft}/${px}`;
  if (key === scaleKey) return;
  scaleKey = key;
  $('#title-block .tb-bar').style.width = `${px}px`;
  $('#title-block .tb-scale-text').textContent = `${ft}′`;
}

// ---------- UI wiring ----------
const sel = $('#room-select');
// entries with a `group` go under that heading
const groups = {};
for (const r of ROOMS) {
  const parent = r.group ? (groups[r.group] ??= sel.appendChild(Object.assign(document.createElement('optgroup'), { label: r.group }))) : sel;
  parent.appendChild(new Option(r.name, r.id));
}
// the house's size: the last line of each version's list, and a note under the controls
const sqft = (n) => `${n.toLocaleString('en-US')} sq ft`;
for (const r of ROOMS) {
  if (r.area) groups[r.group].appendChild(Object.assign(new Option(`House size: ${sqft(r.area.total)}`, ''), { disabled: true }));
}
const sizeNote = $('.hud-body').appendChild(Object.assign(document.createElement('p'), { className: 'hint size-note', hidden: true }));
function showSize(entry) {
  const a = ROOMS.find((r) => r.area && r.group === entry.group)?.area;
  sizeNote.hidden = !a;
  if (a) sizeNote.innerHTML = `<b>House size: ${sqft(a.total)}</b><br>First floor ${a.first.area}${a.second ? `, second floor ${a.second.area}` : ''}. Measured to the outside of the walls; porches and patios not counted.`;
}
sel.addEventListener('change', () => (location.hash = sel.value));
window.addEventListener('hashchange', () => loadRoom(location.hash.slice(1)));

document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
document.querySelectorAll('[data-sheet]').forEach((b) => b.addEventListener('click', () => setSheet(b.dataset.sheet)));
$('#walk-btn').addEventListener('click', () => (walk.on ? exitWalk() : enterWalk()));
$('#t-dims').addEventListener('change', (e) => { opts.dims = e.target.checked; applyLabelVisibility(); });
// Awnings: show or hide every awning (all the houses on a side-by-side site)
function showAwnings() {
  for (const a of room?.awnings || []) a.visible = opts.awnings;
}
$('#t-awnings').addEventListener('change', (e) => { opts.awnings = e.target.checked; showAwnings(); if (opts.blueprint && (sheet === 'plan' || ELEVATIONS.includes(sheet))) setSheet(sheet, zoomedIn()); });
$('#t-roomnames').addEventListener('change', (e) => { opts.roomNames = e.target.checked; if (opts.blueprint) setSheet(sheet, zoomedIn()); else applyLabelVisibility(); });
$('#t-dimensions').addEventListener('change', (e) => { opts.dimensions = e.target.checked; if (opts.blueprint) setSheet(sheet, zoomedIn()); else applyLabelVisibility(); /* (zoomed in: stay there) */ });
$('#t-cutaway').addEventListener('change', (e) => (opts.cutaway = e.target.checked));
$('#t-roof').addEventListener('change', (e) => (opts.roof = e.target.checked));
$('#t-ceiling').addEventListener('change', (e) => (opts.ceiling = e.target.checked));
$('#t-plumbing').addEventListener('change', (e) => { opts.plumbing = e.target.checked; opts.plumbingAuto = false; applyLabelVisibility(); if (room?.plumbing) room.plumbing.visible = opts.plumbing; if (opts.blueprint && room?.level === 'crawl') setSheet(sheet, zoomedIn()); });
$('#t-hvac').addEventListener('change', (e) => { opts.hvac = e.target.checked; opts.hvacAuto = false; applyLabelVisibility(); if (room?.hvac) room.hvac.visible = opts.hvac; });
$('#t-materials').addEventListener('change', showMaterials);
$('#t-insulation').addEventListener('change', (e) => toggleInsulation(e.target.checked));
$('#t-wiring').addEventListener('change', (e) => { opts.wiring = e.target.checked; if (room?.wiring) room.wiring.visible = opts.wiring; });
$('#t-env').addEventListener('change', (e) => { opts.env = e.target.checked; opts.envTouched = true; showEnvironment(); });
$('#t-framing').addEventListener('change', (e) => { opts.framing = e.target.checked; showFraming(); });
controls.minZoom = 0.2; // flat camera: how far the sheets zoom
controls.maxZoom = 40;
$('#t-blueprint').addEventListener('change', (e) => { stopPhoto(); opts.blueprint = e.target.checked; applyBlueprint(); });
$('#t-real').checked = opts.real;
$('#t-real').addEventListener('change', (e) => { opts.real = e.target.checked; if (opts.real) realism.load().then(applyLook); else applyLook(); });
if (opts.real) realism.load().then(applyLook).catch((err) => console.warn('Sky photo not loaded:', err));

// ---------- photo render (path tracing) ----------
// traces the current view for a few hundred samples; moving the camera, changing the
// room or closing the bar goes back to the live view
const PHOTO_SAMPLES = 400;
const photo = { on: false, done: false, token: 0 };
async function startPhoto() {
  if (photo.on || opts.blueprint) return;
  exitWalk();
  const token = ++photo.token;
  Object.assign(photo, { on: true, done: false });
  document.body.classList.add('photo');
  $('#photo-bar').hidden = false;
  $('#photo-save').disabled = true;
  $('#photo-status').textContent = 'Preparing the photo render…';
  highlight.visible = false;
  try {
    if (opts.real) await realism.load();
    applyLook();
    // the plain look has no sky to light the scene: use the sky photo for the photo render anyway
    if (!realOn()) await realism.load().then(() => realism.applySky());
    await new Promise((r) => setTimeout(r, 30)); // let the status show before the scene is gathered
    if (token !== photo.token) return;
    controls.update();
    camera.updateMatrixWorld();
    // the sky photo lights the scene, its own sun included: no hemisphere light (a path
    // tracer has none) and no second sun
    hemi.visible = sun.visible = false;
    await realism.startPhoto(camera);
  } catch (err) {
    console.error(err);
    $('#photo-status').textContent = `Photo render failed: ${err.message}`;
    photo.on = false;
    hemi.visible = sun.visible = true;
    return;
  }
  if (token !== photo.token) return;
  photo.started = performance.now();
}
function stopPhoto() {
  if (!photo.on && $('#photo-bar').hidden) return;
  photo.token++;
  Object.assign(photo, { on: false, done: false, started: 0 });
  document.body.classList.remove('photo');
  $('#photo-bar').hidden = true;
  hemi.visible = sun.visible = true;
  realism.stopPhoto();
  applyLook();
  if (selected) highlight.visible = true;
}
function stepPhoto() {
  if (!photo.started) return false;
  if (!photo.done) {
    const n = realism.photoSample();
    const secs = Math.round((performance.now() - photo.started) / 1000);
    if (n >= PHOTO_SAMPLES) {
      photo.done = true;
      realism.tracer.pausePathTracing = true;
      $('#photo-status').textContent = `Photo render done · ${PHOTO_SAMPLES} samples · ${secs} s`;
      $('#photo-save').disabled = false;
    } else {
      $('#photo-status').textContent = `Photo render · ${Math.floor(n)} of ${PHOTO_SAMPLES} samples · ${secs} s`;
      if (n >= 8) $('#photo-save').disabled = false;
    }
  } else realism.photoSample(); // (paused: redraws the finished image)
  return true;
}
$('#photo-btn').addEventListener('click', startPhoto);
$('#photo-close').addEventListener('click', stopPhoto);
// Save the picture. On claude.ai a page can't start a download itself: the file goes through
// its `downloads` feature, which may ask first. Where that can't be used, the picture is shown
// on its own, to be saved from the browser's menu. Anywhere else it is an ordinary download.
$('#photo-save').addEventListener('click', async () => {
  const button = $('#photo-save'), filename = `${(document.title.split(' · ')[0] || 'render').replace(/[^\w .-]+/g, '')} - photo render.png`;
  if (button.dataset.busy) return;
  button.dataset.busy = '1';
  const say = (t, ms = 3000) => { button.textContent = t; if (ms) setTimeout(() => { button.textContent = 'Save image'; }, ms); };
  try {
    const data = await new Promise((done, fail) => renderer.domElement.toBlob((b) => (b ? done(b) : fail(new Error('no picture'))), 'image/png'));
    if (window.claude?.use) {
      say('Saving…', 0);
      const downloads = await window.claude.use('downloads').catch(() => null);
      if (!downloads) { say('Save image', 0); showPicture(data); return; }
      try {
        await downloads.save({ filename, data });
        say('Saved');
      } catch (err) {
        if (err?.code === 'declined') say('Not saved');
        else if (err?.code === 'rate_limited') say('Busy, try again');
        else { say('Save image', 0); showPicture(data); }
      }
      return;
    }
    const a = Object.assign(document.createElement('a'), { download: filename, href: URL.createObjectURL(data) });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    say('Saved');
  } catch (err) {
    console.error(err);
    say('Could not save');
  } finally {
    delete button.dataset.busy;
  }
});
function showPicture(blob) {
  const box = Object.assign(document.createElement('div'), { id: 'photo-copy' }), img = Object.assign(new Image(), { alt: 'Photo render of the house' }), bar = document.createElement('p'), close = Object.assign(document.createElement('button'), { textContent: 'Close' });
  bar.append('Right-click the picture (or press and hold it on a phone) and choose Save image. ', close);
  const read = new FileReader();
  read.onload = () => { img.src = read.result; };
  read.readAsDataURL(blob);
  close.addEventListener('click', () => box.remove());
  box.append(bar, img);
  document.body.append(box);
}
controls.addEventListener('start', () => { if (photo.on) stopPhoto(); });
// moving the camera by hand leaves the named view behind
controls.addEventListener('start', () => { if (!opts.blueprint && viewName !== 'custom') viewName = 'custom'; });
$('#hud-toggle').addEventListener('click', () => document.body.classList.toggle('hud-collapsed'));

window.addEventListener('resize', () => {
  persp.aspect = window.innerWidth / window.innerHeight;
  persp.updateProjectionMatrix();
  if (ortho.userData.half) {
    const a = window.innerWidth / window.innerHeight, h = ortho.userData.half;
    Object.assign(ortho, { left: -h * a, right: h * a });
    ortho.updateProjectionMatrix();
  }
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
  realism.setSize(window.innerWidth, window.innerHeight);
  if (photo.on) stopPhoto();
});

// ---------- loop ----------
const clock = new THREE.Clock();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(clock.getDelta(), 0.1);
  stepTween(now);
  if (walk.on) stepWalk(dt);
  else controls.update();
  fitNearPlane();
  updateVisibility();
  updateCompass();
  updateScaleBar();
  if (opts.blueprint) measure.frame();
  if (selected) highlight.setFromObject(selected);
  if (photo.on) { if (!stepPhoto()) renderer.render(scene, camera); return; }
  // ambient occlusion with the Realistic look, except in single-room (clipped) views
  if (realOn() && !room?.clip) realism.render(camera);
  else renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
});

loadRoom(location.hash.slice(1) || ROOMS[0].id)
  .then(() => {
    document.body.classList.add('ready');
    if (new URLSearchParams(location.search).has('check')) setTimeout(() => console.table(checkOverlaps().map(({ meshes, ...r }) => r)), 100);
  })
  .catch((err) => {
    console.error(err);
    $('#loading').textContent = `Could not load the room: ${err.message}`;
  });

// handy for debugging from the browser console; checkOverlaps() lists coplanar faces
// that would flicker (see js/overlapCheck.js)
const checkOverlaps = (opts) => overlapReport(room.root, { scale: 1 / IN, ...opts });
window.tupeek = { scene, controls, setView, setSheet, checkOverlaps, select, get camera() { return camera; }, get room() { return room; } };
