import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { addBox, panelRects, freeIntervals, vaultHeight, vaultCeiling, vaultEnd, carve } from './geometry.js';
import { createMaterials } from './materials.js';
import * as F from './fixtures.js';
import * as HF from './houseFixtures.js';
import { buildRoom, placeFootprint } from './roomBuilder.js';
import { buildDecks } from './deckBuilder.js';
import { buildPlumbing } from './plumbingBuilder.js';
import { buildWiring } from './wiringBuilder.js';
import { buildHvac, ghostHouse } from './hvacBuilder.js';
import { buildInsulation } from './insulationBuilder.js';
import { buildCrawl, buildHandrails } from './crawlBuilder.js';
import { buildSlabWork } from './slabBuilder.js';
import { gradedGround, gradingWalls } from './groundBuilder.js';
import { groundAt } from '../rooms/grading.js';
import { usePhoto, normalFromTexture, sidingTexture, boardBattenTexture, shingleTexture, stoneTexture, tileTexture, speckleTexture, cmuTexture, brickTexture, riverStoneTexture, woodTexture, standingSeamTexture, grainTexture } from './materials.js';
import { buildGutters } from './gutterBuilder.js';
import { buildRoof, gableGeometry } from './roofBuilder.js';
import { framingMaterial, wallFraming, blockFraming, blockTopFraming, roofFraming, gableFraming, floorFraming } from './framingBuilder.js';
import { fmtIn, fmtFt, fmtFtIn } from './units.js';
import * as IB from './interiorBuilder.js';
import { trueDir, capDir } from './compass.js';

// Builds the whole building from a house config (see rooms/house.js): straight wall
// segments with doors and windows, floors, ceiling, room labels, plan dimensions and
// fixtures. Rooms modeled in detail (the kitchen) are built with buildRoom and dropped
// in without their own walls, floor and ceiling.
//
// With `focus` set to a room name, the same model is built but cut down to that one
// room: `clip` is the box (inches) the viewer clips everything to, and the cut-away
// walls are the ones around the room.

// A wall's local frame depends on which side its room ("inside") is on. Local x runs
// along the wall, local z = 0 is the inside face and the wall body is z ∈ [-t, 0].
const SIDES = {
  south: { rot: 0, origin: (w) => [w.x0, w.z1], along: 'x', flip: false, normal: [0, 1], leftEnd: 'west' },
  north: { rot: Math.PI, origin: (w) => [w.x1, w.z0], along: 'x', flip: true, normal: [0, -1], leftEnd: 'east' },
  west: { rot: -Math.PI / 2, origin: (w) => [w.x0, w.z0], along: 'z', flip: false, normal: [-1, 0], leftEnd: 'north' },
  east: { rot: Math.PI / 2, origin: (w) => [w.x1, w.z1], along: 'z', flip: true, normal: [1, 0], leftEnd: 'south' },
};
const insideFace = (w) => ({ south: w.z1, north: w.z0, west: w.x0, east: w.x1 })[w.inside];

const shade = (hex, dl) => '#' + new THREE.Color(hex).offsetHSL(0, 0, dl).getHexString();

const CORNER_ROT = { 'north-west': 0, 'north-east': -Math.PI / 2, 'south-east': Math.PI, 'south-west': Math.PI / 2 };

export function buildHouse(cfg, focus) {
  // the heating system on its own, or ('hvac:supports') what holds up the second floor's air handler
  const heatView = focus === 'hvac' || focus === 'hvac:supports', supports = focus === 'hvac:supports';
  if (heatView) { // (without its furniture)
    const keep = (l) => (l || []).filter((f) => (supports ? f.hvac === 'ghost' : f.hvac));
    // (the framing would hide the hall's ducts in the main heating view, so it is only in its own)
    if (cfg.hvac) cfg = { ...cfg, hvac: cfg.hvac.filter((p) => (supports ? p.near : p.kind !== 'wood' && p.kind !== 'steel')) };
    cfg = { ...cfg, fixtures: keep(cfg.fixtures), stairs: [], environment: undefined, upper: { ...cfg.upper, fixtures: keep(cfg.upper.fixtures) } };
  }
  // the insulation on its own, or ('insulation:detail') a piece of the first floor's wall taken apart
  const insView = focus === 'insulation' || focus === 'insulation:detail';
  if (insView) cfg = { ...cfg, fixtures: [], stairs: [], hvac: undefined, plumbing: undefined, environment: undefined, upper: { ...cfg.upper, fixtures: [], stairs: [] } };
  const H = cfg.height;
  // the ceiling can be lower than the walls (the floor of the level above sits between)
  const CH = cfg.ceilingHeight ?? H;
  // holes in this level's floor (the stair coming up), and in its ceiling (the stair going on up)
  const floorHoles = (cfg.floorHoles || []).map((h) => ({ x: h.x0, y: h.z0, w: h.x1 - h.x0, h: h.z1 - h.z0 }));
  const ceilingHoles = (cfg.upper?.floorHoles || []).map((h) => ({ x: h.x0, y: h.z0, w: h.x1 - h.x0, h: h.z1 - h.z0, sides: h.sides }));
  const carveAll = (rects, holes) => holes.reduce((rs, h) => carve(rs, h), rects);
  // cfg.lowRoof: a lower gable roof over part of a two-storey house, on this (the first)
  // floor's walls: a roof spec like cfg.roof (x0…z1, ridge, plate, pitch, overhang, rake,
  // rakeStart/rakeEnd), plus depth (roof surface to the vaulted ceiling under it) and ceiling
  // { x0, z0, x1, z1 } (the inside faces under it). Its outside walls run up to it, the flat
  // ceiling stops at it, and a sloped ceiling follows it, closed against the taller part at x0.
  const LR = cfg.lowRoof && !cfg.isUpper ? cfg.lowRoof : null;
  const M = createMaterials(cfg.palette);
  const std = (color, roughness = 0.6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  Object.assign(M, {
    porcelain: std('#fbfbf8', 0.18),
    porcelainSeat: std('#f4f4f1', 0.3),
    porcelainShade: std('#e3e4e2', 0.25),
    appliance: std('#f3f3f1', 0.35),
    mirror: std('#dfe6ea', 0.04, 1),
    beam: std('#3a302b', 0.6, 0.5),
    door: std(cfg.palette.doors || cfg.palette.trim, 0.45),
    // 12×24 porcelain, staggered; wall tile: 12×24 white, laid horizontally
    tileFloor: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, map: tileTexture(cfg.palette.tileFloor || '#a7a8a6', '#8b8c8a', 24, 12) }),
    wallTile: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.15, map: tileTexture(cfg.palette.wallTile || '#f3f3f1', '#d9d9d6', 24, 12) }),
    wallTileShade: std('#dcdcd8', 0.3),
    ledStrip: std('#ffffff', 0.4, 0, { emissive: '#f4f8ff', emissiveIntensity: 1.6 }),
    ground: std(cfg.palette.ground || '#d3d8cf', 0.95),
    stone: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, map: stoneTexture(cfg.palette.stone || '#6e737c') }),
    stoneCap: std(cfg.palette.stoneCap || '#8d929a', 0.85),
    siding: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, map: (cfg.palette.sidingStyle === 'boardBatten' ? boardBattenTexture : sidingTexture)(cfg.palette.siding || '#78838f') }),
    sidingBoth: new THREE.MeshStandardMaterial({ color: cfg.palette.siding || '#78838f', roughness: 0.6, side: THREE.DoubleSide }),
    exteriorTrim: std(cfg.palette.exteriorTrim || '#f4f2ea', 0.5),
    windowFrame: std(cfg.palette.windowFrame || '#1f1d1c', 0.45),
    // roofing: asphalt shingles, or standing-seam metal (palette.roofType: 'metal', colour palette.roofMetal)
    shingles: cfg.palette.roofType === 'metal'
      ? new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.38, metalness: 0.25, side: THREE.DoubleSide, map: standingSeamTexture(cfg.palette.roofMetal || '#f3f3f1') })
      : new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, side: THREE.DoubleSide, map: shingleTexture(cfg.palette.shingles || '#45474b') }),
    // the raised seams of a metal roof (and the awnings' tops), a touch lighter than the panels
    roofSeam: new THREE.MeshStandardMaterial({ color: shade(cfg.palette.roofMetal || '#f3f3f1', 0.03), roughness: 0.32, metalness: 0.3, side: THREE.DoubleSide }),
    roofUnder: new THREE.MeshStandardMaterial({ color: cfg.palette.roofUnder || '#d9d6cf', roughness: 0.9, side: THREE.DoubleSide }),
    soffit: std(cfg.palette.soffit || '#f2f0e8', 0.6),
    fascia: new THREE.MeshStandardMaterial({ color: cfg.palette.fascia || '#f4f2ea', roughness: 0.5, side: THREE.DoubleSide }),
    wood: std('#b48a5a', 0.8),
    stoneStep: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, map: speckleTexture(cfg.palette.stoneStep || '#8c8f93') }),
    obscureGlass: new THREE.MeshStandardMaterial({ color: '#e9eef0', roughness: 0.35, transparent: true, opacity: 0.7 }),
    dimension: new THREE.MeshBasicMaterial({ color: '#3d4b5c' }),
    // concrete block walls (construction: 'cmu'): bare block outside, painted block inside
    // outside face of the block: bare block, or clad in vertical wood siding (palette.cmuClad)
    cmuOut: cfg.palette.cmuClad
      ? new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, map: sidingTexture(cfg.palette.cmuClad) })
      : new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, map: cmuTexture(cfg.palette.cmu || '#a3a19b', cfg.palette.mortar || '#b9b6ae') }),
    timber: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75, map: grainTexture(cfg.palette.timber || '#8a5a33') }),
    cmuIn: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, map: cmuTexture(cfg.palette.walls || '#ebe8e1', shade(cfg.palette.walls || '#ebe8e1', -0.06)) }),
    cmuBlock: std(cfg.palette.cmu || '#a3a19b', 0.95),
    frame: std(cfg.palette.frames || '#3a3631', 0.4, 0.3),
    slabJoint: std('#5d5c58', 0.9),
    brick: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, map: brickTexture(cfg.palette.brick || '#8e4b3a', cfg.palette.brickMortar || '#c9c2b6') }),
    riverStone: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, map: riverStoneTexture(cfg.palette.stoneMortar || '#8f897f') }),
    firebox: std('#2b2724', 0.95),
    // both faces of a screened porch's walls are outside: siding on each
    sidingPlain: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, map: (cfg.palette.sidingStyle === 'boardBatten' ? boardBattenTexture : sidingTexture)(cfg.palette.siding || '#78838f') }),
    ceilingWood: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, side: THREE.DoubleSide, map: woodTexture(cfg.palette.porchCeiling || '#b58a5c', 4) }),
  });
  // photo materials (palette.sidingPhoto: a photo set for the siding, e.g. 'cedar', with
  // palette.sidingTint over it) and relief worked out from the painted textures, so
  // battens, grooves, mortar joints and roof seams catch the light
  for (const k of ['siding', 'sidingPlain']) {
    if (cfg.palette.sidingPhoto) usePhoto(M[k], cfg.palette.sidingPhoto, { tint: cfg.palette.sidingTint });
    else M[k].normalMap = normalFromTexture(M[k].map, 3);
  }
  M.cmuOut.normalMap = normalFromTexture(M.cmuOut.map, 3);
  M.cmuIn.normalMap = normalFromTexture(M.cmuIn.map, 2);
  if (cfg.palette.roofType === 'metal') M.shingles.normalMap = normalFromTexture(M.shingles.map, 2);
  const I = IB.interiorMaterials(cfg.palette);
  const colors = {};
  const ctx = {
    M, style: cfg.style?.doorStyle || 'shaker', handle: cfg.style?.handle || 'bar', room: { height: CH },
    windowTrim: cfg.style?.windowTrim, windowSill: cfg.style?.windowSill,
    color: (c, metal) => (colors[c + metal] ??= std(c, metal ? 0.35 : 0.5, metal ? 0.7 : 0)),
  };

  const root = new THREE.Group();
  root.name = cfg.id;
  const walls = [];
  const wallGroups = new Map();
  const labels = [];
  const tag = (obj, info) => ((obj.userData.info = info), obj);
  // an element's own materials, else the config's default for that kind of surface
  const mats = (own, surface) => own ?? cfg.surfaces?.[surface];
  const label = (parent, html, x, y, z, cls = '') => {
    const el = document.createElement('div');
    el.className = `dim-label ${cls}`;
    el.innerHTML = html;
    const o = new CSS2DObject(el);
    o.position.set(x, y, z);
    parent.add(o);
    labels.push(o);
    return o;
  };

  const xs = cfg.footprint.flatMap((r) => [r[0], r[2]]), zs = cfg.footprint.flatMap((r) => [r[1], r[3]]);
  const bbox = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };

  // ---------- ground, floors, ceiling ----------
  const gm = 240;
  const grade = cfg.grade ?? 0; // ground level relative to the floor inside
  let ground = null;
  if (!cfg.isUpper && !cfg.isTwin) {
    const gw = bbox.x1 - bbox.x0 + 2 * gm, gd = bbox.z1 - bbox.z0 + 2 * gm;
    let geo = new THREE.PlaneGeometry(gw, gd);
    if (cfg.slabWork && focus === 'level:0') { // (left out under a slab that is cut open, so the trenches can be seen into)
      const at = (x, z) => new THREE.Vector2(x - (bbox.x0 + bbox.x1) / 2, (bbox.z0 + bbox.z1) / 2 - z), s = cfg.slabWork;
      const shape = new THREE.Shape([[-gw / 2, -gd / 2], [gw / 2, -gd / 2], [gw / 2, gd / 2], [-gw / 2, gd / 2]].map((p) => new THREE.Vector2(...p)));
      shape.holes.push(new THREE.Path([at(s.x0, s.z0), at(s.x1, s.z0), at(s.x1, s.z1), at(s.x0, s.z1)]));
      geo = new THREE.ShapeGeometry(shape);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / gw + 0.5, uv.getY(i) / gd + 0.5);
    }
    ground = new THREE.Mesh(geo.rotateX(-Math.PI / 2), M.ground);
    ground.position.set((bbox.x0 + bbox.x1) / 2, grade - 0.6, (bbox.z0 + bbox.z1) / 2);
    ground.receiveShadow = true;
    root.add(ground);
  }
  // ground raised against the house (cfg.grading, rooms/grading.js), and the walls that hold it
  const hills = [];
  if (cfg.grading && !cfg.isUpper) {
    hills.push(gradedGround(cfg, M.ground));
    root.add(hills[0]);
    gradingWalls(root, cfg, M.bankStone ??= usePhoto(new THREE.MeshStandardMaterial(), 'stone', { tint: '#c9ced3' }), tag);
  }

  const ceiling = new THREE.Group();
  root.add(ceiling);
  tag(ceiling, { id: 'Ceiling', type: 'Ceiling', height: CH, materials: mats(undefined, 'ceiling'), notes: cfg.ceilingNotes ?? 'Ceiling height is an estimate until it is measured.' });
  const vaults = cfg.vaults || [];
  for (const [x0, z0, x1, z1] of cfg.footprint) {
    // subfloor sits a hair below the room floors so it only shows under walls and doorways
    const ie = cfg.crawl && !cfg.isUpper ? 1 : 0; // (a floor above the ground stops inside the wall's outside face)
    for (const r of carveAll([{ x: x0 + ie, y: z0 + ie, w: x1 - x0 - 2 * ie, h: z1 - z0 - 2 * ie }], floorHoles)) tag(addBox(root, M.floor, r.x, -1.05, r.y, r.w, 1, r.h, { cast: false }), { id: 'Floor', type: 'Floor', materials: mats(undefined, 'floor') });
    // stone skirt from the ground up to the cap at floor level (1½″ proud of the wall)
    if (grade < -1.05 && cfg.construction !== 'cmu' && !cfg.isUpper) tag(addBox(root, M.stone, x0 - 1.5, grade - 0.6, z0 - 1.5, x1 - x0 + 3, -2.5 - grade + 0.6, z1 - z0 + 3), { id: 'Stone skirt', type: 'Stone veneer skirt', height: -grade, materials: mats(undefined, 'stone'), notes: `From the ground up to the floor, about ${fmtIn(-grade)}. ⚠ Height estimated from the photos.` });
    // flat ceiling everywhere except under the vaults
    let flat = [{ x: x0, y: z0, w: x1 - x0, h: z1 - z0 }];
    for (const v of [...vaults, ...(cfg.ceilings || []), ...(cfg.slopes || []), ...(LR ? [LR] : [])]) flat = carve(flat, { x: v.x0, y: v.z0, w: v.x1 - v.x0, h: v.z1 - v.z0 });
    if (cfg.ceilingFollowsRoof) flat = []; // built under the roof, below
    // a ceiling below the wall tops stops just inside the outside faces (it would show on them)
    const e = CH < H ? 1 : 0;
    for (const r of carveAll(flat, ceilingHoles)) {
      const x0c = Math.max(r.x, x0 + e), x1c = Math.min(r.x + r.w, x1 - e), z0c = Math.max(r.y, z0 + e), z1c = Math.min(r.y + r.h, z1 - e);
      if (x1c > x0c && z1c > z0c) addBox(ceiling, M.ceiling, x0c, CH, z0c, x1c - x0c, 1, z1c - z0c, { cast: false });
    }
  }
  // the sides of a hole through the ceiling and the floor above (the stairwell), drywall
  // (sides: which of 'north', 'south', 'west', 'east' to line; all by default)
  for (const h of ceilingHoles) {
    const top = H, t = 0.5, has = (k) => !h.sides || h.sides.includes(k);
    if (has('north')) addBox(ceiling, M.wall, h.x, CH, h.y - t, h.w, top - CH, t, { cast: false });
    if (has('south')) addBox(ceiling, M.wall, h.x, CH, h.y + h.h, h.w, top - CH, t, { cast: false });
    if (has('west')) addBox(ceiling, M.wall, h.x - t, CH, h.y - t, t, top - CH, h.h + 2 * t, { cast: false });
    if (has('east')) addBox(ceiling, M.wall, h.x + h.w, CH, h.y - t, t, top - CH, h.h + 2 * t, { cast: false });
  }

  // rooms with a lower flat ceiling (the walls carry on up behind it)
  for (const c of cfg.ceilings || []) {
    if (c.follow) continue; // built with the roof, below
    tag(addBox(ceiling, M.ceiling, c.x0, c.height, c.z0, c.x1 - c.x0, 1, c.z1 - c.z0, { cast: false }), { id: c.id || 'Ceiling', type: 'Ceiling', height: c.height, materials: mats(c.materials, 'ceiling'), notes: c.notes });
  }

  // vaulted ceilings: rise from H at x0 and x1 to the peak over the middle (ridge along z)
  const ceilingAt = (x, z) => {
    const v = vaults.find((a) => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1);
    return v ? vaultHeight(v, H, x) : H;
  };

  // single sloped ceilings (one side of a roof): the height follows `along` (a vault's
  // shape) between x0 and x1; `ends` close the gap above the wall tops
  for (const s of cfg.slopes || []) {
    const h = (x) => vaultHeight(s.along, H, x);
    const sg = new THREE.Group();
    ceiling.add(sg);
    const lo = h(s.x0) < h(s.x1) ? s.x0 : s.x1, hi = lo === s.x0 ? s.x1 : s.x0;
    const run = Math.abs(hi - lo), rise = h(hi) - h(lo), len = Math.hypot(run, rise);
    const pg = new THREE.Group();
    pg.position.set(lo, h(lo), s.z0);
    pg.rotation.z = (hi > lo ? 1 : -1) * Math.atan2(rise, run);
    addBox(pg, M.ceiling, hi > lo ? 0 : -len, 0, 0, len, 1, s.z1 - s.z0, { cast: false });
    sg.add(pg);
    for (const e of s.ends || []) {
      if (e.z !== undefined) {
        const sh = new THREE.Shape([new THREE.Vector2(s.x0, H), new THREE.Vector2(s.x1, H), new THREE.Vector2(s.x1, h(s.x1) + 1), new THREE.Vector2(s.x0, h(s.x0) + 1)]);
        const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: e.t, bevelEnabled: false }), M.wall);
        m.position.z = e.z;
        sg.add(m);
      } else addBox(sg, M.wall, e.x, H, s.z0, e.t, Math.max(h(e.x), h(e.x + e.t)) + 1 - H, s.z1 - s.z0);
    }
    for (const [lx, lz] of s.lights || []) F.recessedLight(ceiling, ctx, lx, lz, h(lx), Math.atan((h(lx + 1) - h(lx - 1)) / 2));
    tag(sg, { id: s.id, type: 'Sloped ceiling', height: Math.max(h(s.x0), h(s.x1)), materials: mats(s.materials, 'ceiling'), notes: s.notes });
  }
  for (const v of vaults) {
    const vg = new THREE.Group();
    ceiling.add(vg);
    vaultCeiling(vg, M.ceiling, v, H, v.z0, v.z1 - v.z0);
    // end walls above the plate (or above a beam), up to the sloped ceiling
    for (const e of v.ends || []) vg.add(vaultEnd(M.wall, v, H, e.base, e.z, e.t));
    tag(vg, { id: v.id, type: v.type || 'Vaulted ceiling', width: v.x1 - v.x0, height: v.peak, materials: mats(v.materials, 'ceiling'), notes: v.notes });
  }

  for (const r of cfg.rooms || []) {
    const w = r.x1 - r.x0, d = r.z1 - r.z0;
    // one floor for the room, leaving out holes and any `except` areas (an L-shaped room:
    // the rectangle less another room set into a corner), in one group so it reads as one
    const fg = new THREE.Group();
    root.add(fg);
    const cut = [...floorHoles, ...(r.except || []).map((e) => ({ x: e.x0, y: e.z0, w: e.x1 - e.x0, h: e.z1 - e.z0 }))];
    for (const q of carveAll([{ x: r.x0, y: r.z0, w, h: d }], cut)) addBox(fg, r.floor === 'tile' ? M.tileFloor : M.floor, q.x, r.floor === 'tile' ? -0.75 : -1, q.y, q.w, 1 + (r.raise || 0), q.h, { cast: false }); // (raise: how far the finished surface stands over the floor's level)
    const f = fg;
    tag(f, { id: r.name, type: 'Room', width: w, depth: d, materials: mats(r.materials, r.floor === 'tile' ? 'tileFloor' : 'floor'), notes: `${fmtFt(w)} ${trueDir('east–west')} × ${fmtFt(d)} ${trueDir('north–south')}${r.except ? ' overall' : ''}, wall to wall.${r.notes ? ' ' + r.notes : ''}` });
    const [lx, lz] = r.labelAt || [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
    if (r.label !== false) label(root, `<b>${r.name}</b><br>${fmtFt(w)} × ${fmtFt(d)}`, lx, 2 + (r.raise || 0), lz, 'room').userData.owner = f;
  }

  // ---------- rooms built in detail (kitchen) ----------
  const imported = [];
  for (const inc of cfg.include || []) {
    const rc = inc.config;
    const sub = buildRoom(rc, { ceilingAt: (x, z) => ceilingAt(inc.x + x, inc.z + z) });
    for (const w of sub.walls) w.group.removeFromParent();
    sub.root.getObjectByName('floor')?.removeFromParent();
    sub.ceiling.getObjectByName('ceiling')?.removeFromParent();
    sub.root.position.set(inc.x, 0, inc.z);
    root.add(sub.root);
    // keep the room's ceiling lights, hung from the house ceiling
    sub.ceiling.removeFromParent();
    sub.ceiling.position.set(inc.x, 0, inc.z);
    ceiling.add(sub.ceiling);
    if (inc.labels === false) sub.labels.forEach((l) => l.removeFromParent());
    else labels.push(...sub.labels);

    // the room's windows/doors move onto the house wall they sit in
    const { width: W, depth: D } = rc.room;
    for (const o of rc.openings || []) {
      const s = {
        north: { inside: 'south', face: inc.z, a: inc.x + o.start },
        east: { inside: 'west', face: inc.x + W, a: inc.z + o.start },
        south: { inside: 'north', face: inc.z + D, a: inc.x + W - o.start - o.width },
        west: { inside: 'east', face: inc.x, a: inc.z + D - o.start - o.width },
      }[o.wall];
      imported.push({ ...o, ...s, from: rc.name });
    }
  }

  // ---------- roof (only drawn when there is one; walls run up to it) ----------
  // (with a level above, the roof belongs to that level)
  const roof = cfg.roof && !cfg.upper ? buildRoof(cfg, M) : null;
  if (roof) {
    root.add(roof.group);
    tag(roof.group, { id: 'Roof', type: 'Roof', materials: mats(cfg.roof.materials, 'roof'), notes: cfg.roof.notes });
    if (cfg.roof.gutters) roof.group.add(buildGutters(cfg.roof.gutters, cfg.roofLift || 0, tag));
    if (roof.clerestory) {
      root.add(roof.clerestory);
      tag(roof.clerestory, { id: 'Clerestory', type: 'Clerestory windows', materials: ['clerestory'],
        notes: `A continuous ${fmtIn(cfg.roof.split.glass ?? 36)} band of windows along the whole ridge, in the wall between the lower and the upper roof slopes; it sits on a beam carried on posts. ⚠ Beam and posts to be engineered.` });
    }
  }

  const lowRoof = LR ? buildRoof({ ...cfg, roof: LR }, M) : null;
  if (lowRoof) {
    root.add(lowRoof.group);
    tag(lowRoof.group, { id: 'Lower roof', type: 'Roof', materials: mats(LR.materials, 'roof'), notes: LR.notes });
    // the vaulted ceiling under it: two slopes from the walls up to the ridge
    const C = LR.ceiling, dep = LR.depth ?? 12, cy = (x, z) => lowRoof.heightAt(x, z) - dep, zm = (C.z0 + C.z1) / 2;
    M.ceilingBoth ??= Object.assign(M.ceiling.clone(), { side: THREE.DoubleSide });
    M.wallBoth ??= Object.assign(M.wall.clone(), { side: THREE.DoubleSide });
    const lc = new THREE.Group();
    ceiling.add(lc);
    const pos = [];
    for (const [za, zb] of [[C.z0, zm], [zm, C.z1]]) {
      const q = [[C.x0, za], [C.x1, za], [C.x1, zb], [C.x0, zb]].map(([x, z]) => [x, cy(x, z), z]);
      pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    lc.add(new THREE.Mesh(g, M.ceilingBoth));
    // where it meets the taller part: drywall from the flat ceiling up to the slopes
    // its bottom edge: the beam under the taller part's wall, at CH, or LR.stepBottom: a height,
    // or [{ to: z, y }, …, { y }] stepping from north to south
    const sb = Array.isArray(LR.stepBottom) ? LR.stepBottom : [{ y: LR.stepBottom ?? CH }];
    const bottom = [];
    let z = C.z0;
    for (const seg of sb) {
      const z2 = Math.min(seg.to ?? C.z1, C.z1);
      bottom.push([z, seg.y], [z2, seg.y]);
      z = z2;
      if (z >= C.z1) break;
    }
    const outline = [...bottom, [C.z1, cy(C.x0, C.z1)], [zm, cy(C.x0, zm)], [C.z0, cy(C.x0, C.z0)]];
    const tris = THREE.ShapeUtils.triangulateShape(outline.map(([z, y]) => new THREE.Vector2(z, y)), []);
    const sp = [];
    for (const t of tris) for (const i of t) sp.push(C.x0 + 0.05, outline[i][1], outline[i][0]);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    sg.computeVertexNormals();
    lc.add(new THREE.Mesh(sg, M.wallBoth));
    tag(lc, { id: 'Vaulted ceiling (lower roof)', type: 'Ceiling', height: cy(C.x0, zm), materials: mats(undefined, 'ceiling'),
      notes: `Follows the lower roof: ${fmtFt(cy(C.x0, C.z0))} at the walls, ${fmtFt(cy(C.x0, zm))} at the peak.` });
  }

  // ceilings that follow the gable roof (ceilingFollowsRoof: a vaulted top floor), roofDepth
  // below the roof surface; roofCeilings lists zones with their own finish (a porch's boards)
  const ceilingY = (x, z) => (cfg.ceilingFollowsRoof && roof ? roof.heightAt(x, z) - (cfg.roofDepth ?? 12) : lowRoof && x > LR.ceiling.x0 ? lowRoof.heightAt(x, z) - (LR.depth ?? 12) : CH);
  let ceilingPeak = CH;
  if (cfg.ceilingFollowsRoof && roof) {
    const gg = gableGeometry(cfg.roof), alongX = gg.along[0] === 1;
    for (const zn of cfg.roofCeilings || [{ x0: bbox.x0, z0: bbox.z0, x1: bbox.x1, z1: bbox.z1 }]) {
      const parts = alongX && gg.vm > zn.z0 && gg.vm < zn.z1 ? [[zn.x0, zn.z0, zn.x1, gg.vm], [zn.x0, gg.vm, zn.x1, zn.z1]]
        : !alongX && gg.vm > zn.x0 && gg.vm < zn.x1 ? [[zn.x0, zn.z0, gg.vm, zn.z1], [gg.vm, zn.z0, zn.x1, zn.z1]] : [[zn.x0, zn.z0, zn.x1, zn.z1]];
      const pos = [], uv = [];
      for (const [a0, b0, a1, b1] of parts) {
        // (at the ridge line of a split gable each side takes its own slope's height)
        const north = alongX ? b1 <= gg.vm + 0.01 : a1 <= gg.vm + 0.01;
        for (const [x, z] of [[a0, b0], [a1, b1], [a1, b0], [a0, b0], [a0, b1], [a1, b1]]) {
          const nudge = (w) => (Math.abs(w - gg.vm) < 0.01 ? w + (north ? -0.01 : 0.01) : w);
          const y = alongX ? ceilingY(x, nudge(z)) : ceilingY(nudge(x), z);
          pos.push(x, y, z);
          uv.push(x, z);
          ceilingPeak = Math.max(ceilingPeak, y);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const cg = new THREE.Group();
      ceiling.add(cg);
      cg.add(new THREE.Mesh(geo, zn.material === 'wood' ? M.ceilingWood : (M.ceilingBoth ??= Object.assign(M.ceiling.clone(), { side: THREE.DoubleSide }))));
      tag(cg, { id: zn.id || 'Ceiling', type: zn.type || 'Vaulted ceiling (follows the roof)', materials: zn.materials ?? mats(undefined, 'ceiling'), notes: zn.notes ?? cfg.ceilingNotes });
    }
  }

  // ceilings following the living room's hip roof: two slopes up to the ridge and the hipped
  // end, `below` the roof surface so they meet the walls at the wall height; the end above
  // the beam closes the gap up from the kitchen vault
  for (const c of (cfg.ceilings || []).filter((c) => c.follow === 'roof')) {
    if (!roof?.low) continue; // needs a hipped roof (TuPeek's living room); the gable roof has none
    const { at, xm, zr } = roof.low;
    const below = at(c.x0, (c.z0 + c.z1) / 2) - H;
    const y = (x, z) => Math.max(H, at(x, z) - below);
    const zc0 = Math.min(c.z1, zr + (xm - c.x0)), zc1 = Math.min(c.z1, zr + (c.x1 - xm));
    const faces = [
      [[c.x0, c.z0], [xm, c.z0], [xm, zr], [c.x0, zc0]],
      [[xm, c.z0], [c.x1, c.z0], [c.x1, zc1], [xm, zr]],
      [[c.x0, zc0], [xm, zr], [c.x1, zc1]],
    ];
    const pos = [];
    for (const f of faces) for (let i = 1; i + 1 < f.length; i++) for (const [x, z] of [f[0], f[i], f[i + 1]]) pos.push(x, y(x, z), z);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const cg = new THREE.Group();
    ceiling.add(cg);
    cg.add(new THREE.Mesh(geo, M.ceilingBoth ??= Object.assign(M.ceiling.clone(), { side: THREE.DoubleSide })));
    const v = vaults.find((a) => Math.abs(a.z1 - c.z0) < 6);
    if (v) {
      const bot = (x) => Math.max(H, vaultHeight(v, H, x)), xs = [c.x0, (v.x0 + v.x1) / 2, xm, c.x1].sort((p, q) => p - q);
      const sh = new THREE.Shape([...xs.map((x) => new THREE.Vector2(x, bot(x))), ...xs.reverse().map((x) => new THREE.Vector2(x, y(x, c.z0) + 1))]);
      const end = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 4, bevelEnabled: false }), M.wall);
      end.position.z = c.z0 - 4;
      cg.add(end);
    }
    for (const [lx, lz] of c.lights || []) F.recessedLight(cg, ctx, lx, lz, y(lx, lz), 0);
    // ceiling electrical boxes (for a fan or a light still to be chosen)
    for (const bx of c.boxes || []) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 1.5, 24), ctx.color('#2f78c8', false));
      m.position.set(bx.at[0], y(...bx.at) - 0.75, bx.at[1]);
      const bg = new THREE.Group();
      bg.add(m);
      cg.add(bg);
      tag(bg, { id: bx.id, type: 'Ceiling electrical box', materials: bx.materials, notes: bx.notes });
    }
    tag(cg, { id: c.id, type: 'Sloped ceiling (follows the roof)', height: y(xm, c.z0), materials: mats(c.materials, 'ceiling'), notes: c.notes });
  }

  // ---------- walls, doors, windows ----------
  // each wall's drywall/siding goes in its own `finish` group and its studs in a hidden
  // framing mesh, so the Framing checkbox can swap one for the other
  const FM = framingMaterial(), finish = [], framingLayers = [];
  const cladRuns = []; // outside faces of clad walls, for the corner flashing
  for (const spec of cfg.walls) {
    const fr = SIDES[spec.inside];
    const L = fr.along === 'x' ? spec.x1 - spec.x0 : spec.z1 - spec.z0;
    const t = fr.along === 'x' ? spec.z1 - spec.z0 : spec.x1 - spec.x0;
    const min = fr.along === 'x' ? spec.x0 : spec.z0;
    const g = new THREE.Group();
    const [ox, oz] = fr.origin(spec);
    g.position.set(ox, 0, oz);
    g.rotation.y = fr.rot;
    root.add(g);
    wallGroups.set(spec, g);

    const own = (spec.openings || []).map((o) => ({ ...o }));
    for (const o of imported) {
      if (o.inside === spec.inside && Math.abs(o.face - insideFace(spec)) < 0.5 && o.a >= min - 0.01 && o.a + o.width <= min + L + 0.01) {
        own.push({ ...o, at: o.a - min, notes: o.notes });
        o.used = true;
      }
    }
    const ops = own.map((o) => ({
      bottom: 0,
      height: o.type === 'window' ? 48 : 80,
      ...o,
      start: fr.flip ? L - o.at - o.width : o.at,
      hingeSide: o.hinge === fr.leftEnd ? 'left' : 'right',
      // a shaped opening (o.shape: [[u, v], …] from its `at` corner and bottom, u the same
      // way as `at`, e.g. a triangle under a gable): its outline in the wall's own frame
      points: o.shape ? o.shape.map(([u, v]) => [fr.flip ? L - o.at - u : o.at + u, (o.bottom ?? 0) + v]) : undefined,
    }));

    // steel beams running inside this wall are left exposed: cut the wall away around them
    // (beamCuts: where the framing has to make way for a beam, along the wall or crossing it)
    // inside walls under a floor above stop just over the ceiling (the floor framing runs over them)
    const WH = !spec.exterior && cfg.upper ? CH + 1 : H;
    let rects = panelRects(L, WH, ops);
    const beamCuts = [];
    for (const b of cfg.beams || []) {
      const [bx0, bz0] = b.from, [bx1, bz1] = b.to;
      const [p0, p1, q0, q1] = fr.along === 'x' ? [bx0, bx1, bz0, bz1] : [bz0, bz1, bx0, bx1];
      const [w0, w1] = fr.along === 'x' ? [spec.z0, spec.z1] : [spec.x0, spec.x1];
      const y0 = b.bottom ?? H - b.depth;
      if (Math.abs(p1 - p0) < 0.01 && Math.max(q0, q1) > w0 && Math.min(q0, q1) < w1 && p0 > min && p0 < min + L) {
        // crossing the wall (its end sits in it): local x of the beam, flange wide
        const at = p0 - min - b.flange / 2;
        beamCuts.push({ a: fr.flip ? L - at - b.flange : at, b: (fr.flip ? L - at - b.flange : at) + b.flange, y0, y1: y0 + b.depth, along: false });
        continue;
      }
      if (Math.abs(q1 - q0) > 0.01 || q0 <= w0 || q0 >= w1) continue; // not running along inside this wall
      const a = Math.max(Math.min(p0, p1), min), e = Math.min(Math.max(p0, p1), min + L);
      if (e <= a) continue;
      const at = a - min, w = e - a;
      rects = carve(rects, { x: fr.flip ? L - at - w : at, w, y: y0, h: b.depth });
      beamCuts.push({ a: fr.flip ? L - at - w : at, b: (fr.flip ? L - at - w : at) + w, y0, y1: y0 + b.depth, along: true });
    }
    const fin = new THREE.Group();
    g.add(fin);
    finish.push(fin);
    const toWorld = (lx, lz) => [ox + lx * Math.cos(fr.rot) + lz * Math.sin(fr.rot), oz - lx * Math.sin(fr.rot) + lz * Math.cos(fr.rot)];
    const outward = () => { const [p, q] = [toWorld(0, -t), toWorld(0, 0)]; return [Math.sign(Math.round(p[0] - q[0])), Math.sign(Math.round(p[1] - q[1]))]; };
    const cmu = (spec.construction ?? (spec.exterior ? cfg.construction : undefined)) === 'cmu';
    if (cmu) {
      // block faces (painted inside, bare outside), from the footing below grade up to H,
      // then up to the roof as a gable
      const gb = Math.min(0, grade - 0.6);
      const lowTop = lowRoof && spec.exterior ? (lx) => { const [x, z] = toWorld(lx, -t); return x > LR.x0 + 0.5 ? Math.max(H, lowRoof.heightAt(x, z) - lowRoof.under) : H; } : null;
      const topAt = roof && spec.exterior ? (lx) => roof.heightAt(...toWorld(lx, -t)) - (roof.under ?? 0) : lowTop; // (under a lower roof: up to it)
      // palette.exteriorFoam: { depth, furring, facing, base, out }: rigid insulation outside the
      // block, furring, then siding (or the stone below) out to `out` from the block; a metal
      // cover over a removable strip `base` high at the ground, and a sloped flashing on top
      const foam = spec.exterior ? cfg.palette.exteriorFoam : null, behind = foam ? foam.depth + foam.furring : 0;
      const clad0 = foam ? (cfg.grading?.wall ?? grade) + foam.base : gb;
      // (cfg.blockTop with the block left bare: block up to there, then the short framed wall in
      // the upstairs siding, with a drip flashing where they meet)
      const bareTop = spec.exterior && !foam && cfg.blockTop;
      fin.add(masonryWall(spec.exterior ? [M.cmuOut, M.cmuIn, M.cmuOut] : [M.cmuIn, M.cmuIn, M.cmuIn], L, t, gb, bareTop || H, ops, bareTop ? null : topAt)); // (outside walls' ends and top match their outside face)
      // cfg.insideFoam: { depth, strap, board }: insulation inside an outside block wall: foam,
      // strips and drywall, their face that much further into the room; the foam and strips on
      // their own under the Framing checkbox. (Walls along x stop inside the end walls.)
      const LN = spec.exterior ? cfg.insideFoam : null;
      if (LN) {
        const li = LN.depth + LN.strap + LN.board, trim = fr.along === 'x' ? t : 0, l2 = L - 2 * trim, holes = ops.map((o) => ({ ...o, start: o.start - trim }));
        const foot = cfg.slabWork?.top ?? 0, slab = (m, from, d, y1, y0 = 0) => { const w = masonryWall([m, m, m], l2, d, y0, y1, holes.map((o) => (o.bottom ? o : { ...o, bottom: y0, height: o.height - y0 })), null); w.position.set(trim, 0, from); return w; };
        const board = slab(M.wall, 0.02, li - 0.02, H);
        fin.add(board);
        tag(board, { id: `${spec.id} (inside)`, type: 'Insulated wall lining', depth: li, materials: ['insideFoam'], notes: spec.notes });
        const layer = new THREE.Group();
        M.foam ??= std('#a9c7dc', 0.9);
        layer.add(slab(M.foam, 0.02, LN.depth - 0.02, CH, foot)); // (down to the slab, under the finished floor)
        for (let x = trim + 0.5; x < L - trim - 2.5; x += 16) {
          let y = foot;
          for (const [b, h] of [...ops.filter((o) => o.start < x + 2.5 && o.start + o.width > x).map((o) => [o.bottom, o.bottom + o.height]).sort((p, q) => p[0] - q[0]), [CH, CH]]) { if (b - y > 1) addBox(layer, FM, x, y, LN.depth, 2.5, b - y, LN.strap); y = Math.max(y, h); }
        }
        layer.visible = false;
        g.add(layer);
        framingLayers.push(layer);
        tag(layer, { id: `${spec.id} (insulation)`, type: 'Rigid insulation, inside', depth: LN.depth, materials: ['insideFoam'], notes: spec.notes });
      }
      if (bareTop) {
        const upper = masonryWall([M.sidingPlain, M.wall, M.sidingPlain], L, t, bareTop, H, [], null), e = fr.along === 'z' ? t : 0;
        tag(upper, { id: `${spec.id} (short wall on the block)`, type: 'Framed wall in the upstairs siding', height: H - bareTop, materials: ['blockTopWall'], notes: 'The upstairs siding carried down over the short framed wall to the top of the block.' });
        fin.add(upper);
        addBox(fin, M.fascia, -e - 0.75, bareTop - 0.5, -t - 0.75, L + 2 * e + 1.5, 1, 0.75);
      }
      // stone wainscot on an outside wall (palette.wainscot: { height, cap, depth, color }):
      // stacked stone veneer from the ground up to `height` above the floor, broken at doors,
      // under a projecting stone cap; the wall's own finish carries on above
      const ws = cfg.palette.wainscot;
      if (ws && spec.exterior) {
        const sd = behind + (ws.depth ?? 2), top = ws.height ?? 33, capH = ws.cap ?? 3, gb = clad0; // (over the insulation, if any)
        // run past the corners so the veneer wraps round them (walls along z start inside the others)
        const e = (fr.along === 'z' ? t : 0) + sd;
        // kind 'brick': modular brick (8″ × 2⅔″ courses) in ws.color with ws.mortar joints;
        // otherwise stacked stone (a photo material)
        const brick = ws.kind === 'brick';
        if (!M.wainscot && brick) {
          const map = brickTexture(ws.color || '#7d8084', ws.mortar || '#b4b3ae');
          M.wainscot = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88, map, normalMap: normalFromTexture(map, 4) });
        }
        M.wainscot ??= usePhoto(new THREE.MeshStandardMaterial(), 'stone', { tint: ws.tint }); // (stacked stone photo)
        M.wainscotCap ??= std(ws.capColor || '#9a9a96', 0.85);
        const sw = new THREE.Group();
        fin.add(sw);
        // solid pieces with the windows cut through them (no seams beside the windows),
        // broken only where an opening (a door) rises through the top; the cap the same
        const through = (o) => o.bottom < top && o.bottom + o.height > top - 0.05;
        const doors = ops.filter(through).map((o) => [o.start + e, o.start + o.width + e]);
        for (const [a0, a1] of freeIntervals(L + 2 * e, doors)) {
          const holes = ops.filter((o) => o.bottom < top && !through(o) && o.start + e >= a0 - 0.01 && o.start + e + o.width <= a1 + 0.01)
            .map((o) => { const b = Math.max(o.bottom, gb + 0.05); return { start: o.start + e - a0, width: o.width, bottom: b, height: o.bottom + o.height - b }; });
          const veneer = masonryWall([M.wainscot, M.wainscot, M.wainscot], a1 - a0, sd, gb, top, holes, null);
          veneer.position.set(a0 - e, 0, -t - sd);
          sw.add(veneer);
        }
        for (const [a0, a1] of freeIntervals(L + 2 * e, doors)) addBox(sw, M.wainscotCap, a0 - e - (a0 < 0.01 ? 1 : 0), top, -t - sd - 1.5, a1 - a0 + (a0 < 0.01 ? 1 : 0) + (a1 > L + 2 * e - 0.01 ? 1 : 0), capH, sd + 1.5);
        tag(sw, brick
          ? { id: `${spec.id} (brick wainscot)`, type: 'Brick wainscot', height: top - grade, materials: ['brickWainscot'],
            notes: `Brick veneer from the ground to ${fmtIn(top)} above the floor, under a ${fmtIn(capH)} cast stone cap; the siding starts above it.` }
          : { id: `${spec.id} (stone wainscot)`, type: 'Stone wainscot', height: top - grade, materials: ['stoneWainscot'],
            notes: `${foam ? 'Thin stacked stone veneer on cement board, over furring and rigid insulation,' : 'Stacked stone veneer'} from the ground to ${fmtIn(top)} above the floor, under a ${fmtIn(capH)} stone cap; the siding starts above it.` });
      }
      if (foam) {
        const wrap = (parent, m, d, y0, y1, holes) => { // a layer from the block's face out to d, wrapped round the corners
          const e = (fr.along === 'z' ? t : 0) + d, w = masonryWall([m, m, m], L + 2 * e, d, y0, y1, holes ? ops.filter((o) => o.bottom + o.height < y1).map((o) => ({ ...o, start: o.start + e, bottom: Math.max(o.bottom, y0 + 0.05), height: o.bottom + o.height - Math.max(o.bottom, y0 + 0.05) })) : [], null);
          w.position.set(-e, 0, -t - d);
          parent.add(w);
          return w;
        };
        M.foamCover ??= std('#4a4d50', 0.5, 0.3);
        const skin = new THREE.Group();
        fin.add(skin);
        wrap(skin, M.foamCover, behind, gb, clad0);
        if (!ws || (ws.height ?? 33) < H) {
          wrap(skin, M.cmuOut, foam.out, clad0, H, true);
          M.cornerFlash ??= std(shade(cfg.palette.cmuClad || '#34383c', -0.02), 0.45, 0.35);
          const e = (fr.along === 'z' ? t : 0) + foam.out + 0.5;
          addBox(skin, M.cornerFlash, -e, H, -t - foam.out - 0.5, L + 2 * e, 0.75, foam.out + 0.5); // flashing over the top edge
        }
        // under the Framing checkbox: the foam and its furring strips, in place of the facing
        const layer = new THREE.Group(), e = (fr.along === 'z' ? t : 0) + foam.depth;
        M.foam ??= std('#a9c7dc', 0.9);
        wrap(layer, M.foam, foam.depth, gb, H, true);
        for (let x = -e + 0.5; x < L + e - 3; x += 16) {
          const cut = ops.filter((o) => o.start < x + 3.5 && o.start + o.width > x).map((o) => [o.bottom, o.bottom + o.height]).sort((p, q) => p[0] - q[0]);
          let y = clad0;
          for (const [b, h] of [...cut, [H, H]]) { if (b - y > 1) addBox(layer, FM, x, y, -t - behind, 3.5, b - y, foam.furring); y = Math.max(y, h); }
        }
        // level strips over them for vertical siding
        const from = ws ? (ws.height ?? 33) + (ws.cap ?? 3) : clad0, e2 = (fr.along === 'z' ? t : 0) + behind;
        for (let y = from; y < H - 4; y = y < H - 27.5 ? y + 24 : y < H - 3.5 ? H - 3.5 : H) {
          for (const [a, b] of freeIntervals(L + 2 * e2, ops.filter((o) => o.bottom < y + 3.5 && o.bottom + o.height > y).map((o) => [o.start + e2, o.start + o.width + e2]))) addBox(layer, FM, a - e2, y, -t - behind - foam.furring, b - a, 3.5, foam.furring);
        }
        layer.visible = false;
        g.add(layer);
        framingLayers.push(layer);
        tag(layer, { id: `${spec.id} (insulation)`, type: 'Rigid insulation, outside', depth: foam.depth, materials: ['exteriorFoam'], notes: `${fmtIn(foam.depth)} of rigid foam over the block, from below the ground to the top of the block, with 1×4 furring strips at 16″ screwed through it${ws && (ws.height ?? 33) >= H ? '' : ', and level strips at 24″ over those for the vertical siding'}. The bottom ${fmtIn(foam.base)} above the ground is a removable strip behind a metal cover, so the block can be checked for termites.` });
      }
      if (spec.exterior && cfg.palette.cmuClad) cladRuns.push({ along: fr.along, t, a: toWorld(0, -t), b: toWorld(L, -t), out: outward(), y0: ws ? (ws.height ?? 33) + (ws.cap ?? 3) : clad0, y1: H, s: foam ? foam.out : 0 });
      // cfg.blockTop: the block stops there, and a short framed wall carries on up to the joists
      const BT = spec.exterior ? cfg.blockTop : null;
      const blocks = blockFraming(M.cmuBlock, L, t, BT ?? H, ops, BT ? null : topAt, grade);
      if (BT) {
        const wood = blockTopFraming(FM, L, BT, fr.along === 'z' ? H : cfg.upper.floorFraming.top - cfg.upper.floorFraming.depth, -t);
        wood.visible = false;
        g.add(wood);
        framingLayers.push(wood);
        tag(wood, { id: `${spec.id} (framing on the block)`, type: 'Short framed wall', depth: 7.25, materials: ['blockTopWall'], notes: spec.notes });
      }
      blocks.visible = false;
      g.add(blocks);
      framingLayers.push(blocks);
      tag(blocks, { id: `${spec.id} (blocks)`, type: 'Concrete block wall', depth: t, materials: ['cmuBlock'],
        notes: `8 × 8 × 16 concrete blocks (${fmtIn(t)} thick) in running bond on 8″ courses, from the footing up${topAt ? ' and up the gable to the roof' : ''}, with a lintel over each opening. ⚠ Coursing drawn to the standard module; lintels, bond beams, grout and reinforcing not designed.` });
    } else if (cfg.ceilingFollowsRoof && roof) {
      // under a vaulted ceiling: each wall one piece up to the roof (outside walls) or to the
      // ceiling (inside walls); siding outside, drywall inside (siding both sides on a porch)
      const topAt = spec.exterior ? (lx) => roof.heightAt(...toWorld(lx, -t)) - (roof.under ?? 0) : (lx) => ceilingY(...toWorld(lx, -t / 2)) + 0.5;
      const out = spec.exterior ? M.sidingPlain : M.wall, inn = spec.bothOut ? M.sidingPlain : M.wall;
      fin.add(masonryWall([out, inn, spec.exterior ? out : inn], L, t, spec.exterior ? -(cfg.wallDrop ?? 0) : 0, H, ops, topAt)); // (outside walls down over the floor framing to the block)
      // palette.upperBand: { height }: the first floor's dark siding carried up the outside of
      // these walls to `height` above the floor (the window sills), the wall's own siding above
      const band = cfg.palette.upperBand;
      if (band && spec.exterior && band.height > -(cfg.wallDrop ?? 0) + 0.01) { // (nothing to add if it stops at or below the block)
        M.bandSiding ??= new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, map: sidingTexture(cfg.palette.cmuClad || '#34383c') });
        M.bandSiding.normalMap ??= normalFromTexture(M.bandSiding.map, 3);
        const y0 = -(cfg.wallDrop ?? 0), e = 0.5, bops = ops.map((o) => ({ ...o, start: o.start + e, bottom: o.bottom - y0 }));
        for (const r of panelRects(L + 2 * e, band.height - y0, bops)) sidingBox(fin, M.bandSiding, r.x - e, r.y + y0, -t - 0.5, r.w, r.h, 0.5);
        // and round the wall's ends (walls along x run past the corners), so the upper siding
        // on the end grain stops at the band too
        if (fr.along === 'x') for (const lx of [-0.5, L]) {
          const m = addBox(fin, M.bandSiding, lx, y0, -t - 0.5, 0.5, band.height - y0, t + 0.5, { cast: false });
          const pp = m.geometry.attributes.position, uu = m.geometry.attributes.uv;
          for (let i = 0; i < pp.count; i++) uu.setXY(i, pp.getZ(i) + t / 2, pp.getY(i) + y0 + (band.height - y0) / 2);
        }
        cladRuns.push({ along: fr.along, t, a: toWorld(0, -t), b: toWorld(L, -t), out: outward(), y0, y1: band.height, s: 0.5 });
      }
      // the ridge beam, where it crosses a gable wall: the framing under it stops at its underside
      const gr = spec.exterior && cfg.roof.ridgeBeam && !cfg.roof.split ? gableGeometry(cfg.roof) : null, across = (lx) => { const [x, z] = toWorld(lx, 0); return gr.along[0] ? z : x; };
      const lr = gr && Math.abs(across(L) - across(0)) > 1 ? ((gr.vm - across(0)) / (across(L) - across(0))) * L : null, rb = cfg.roof.ridgeBeam;
      const ridge = lr === null ? null : { a: lr - rb.width / 2, b: lr + rb.width / 2, y: gr.ridgeY - 1.35 - rb.depth };
      const studs = wallFraming(FM, L, t, H, ops, topAt, beamCuts, ridge);
      studs.visible = false;
      g.add(studs);
      framingLayers.push(studs);
      tag(studs, { id: `${spec.id} (framing)`, type: 'Wall framing', depth: t, materials: ['studFraming'],
        notes: `${t >= 5.5 ? '2×6' : '2×4'} studs 16″ on centre, up to the roof or the vaulted ceiling, with king and jack studs and headers round the openings. ⚠ Stud layout drawn to standard spacing, not designed.` });
    } else {
      for (const r of rects) addBox(fin, M.wall, r.x, r.y, -t, r.w, r.h, t, { cast: false });
      const studs = wallFraming(FM, L, t, WH, ops, wallTop(cfg, spec, roof, (lx) => toWorld(lx, -t / 2), fr.along), beamCuts);
      studs.visible = false;
      g.add(studs);
      framingLayers.push(studs);
      tag(studs, { id: `${spec.id} (framing)`, type: 'Wall framing', depth: t, materials: ['studFraming'],
        notes: `${t >= 5.5 ? '2×6' : '2×4'} studs 16″ on centre on a bottom plate and a double top plate, with king and jack studs, headers and sills around the openings. ⚠ Stud layout drawn to standard spacing, not counted from the photos.` });
    }
    const vaulted = cfg.ceilingFollowsRoof && roof;
    if (spec.exterior && roof && !cmu && !vaulted) {
      // siding on the outside face, up to the roof; the stone cap runs along the bottom
      const skin = new THREE.Group();
      for (const r of panelRects(L, H, ops)) sidingBox(skin, M.siding, r.x, r.y, -t - 0.6, r.w, r.h, 0.6);
      const prof = [];
      for (let lx = 0; lx <= L; lx = Math.min(L, lx + 3) + (lx === L ? 1 : 0)) prof.push([lx, roof.heightAt(...toWorld(lx, -t - 0.6)) - (roof.under ?? 0)]);
      if (Math.max(...prof.map((q) => q[1])) > H + 0.5) {
        const sh = new THREE.Shape([new THREE.Vector2(0, H), new THREE.Vector2(L, H), ...prof.reverse().map(([x, y]) => new THREE.Vector2(x, Math.max(H, y)))]);
        const band = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false }), M.siding);
        band.position.z = -t - 0.6;
        band.castShadow = band.receiveShadow = true;
        skin.add(band);
      }
      tag(skin, { id: `${spec.id} (outside)`, type: 'Siding', materials: mats(spec.outsideMaterials, 'siding') });
      fin.add(skin);
      const cap = addBox(g, M.stoneCap, -3, -2.5, -t - 3, L + 6, 2.5, 3.2);
      tag(cap, { id: 'Stone cap', type: 'Stone skirt cap', materials: mats(undefined, 'stone') });
    }
    const endA = fr.along === 'x' ? 'west' : 'north';
    tag(g, { id: spec.id, type: cmu ? `${spec.exterior ? 'Exterior' : 'Interior'} wall, concrete block` : spec.exterior ? 'Exterior wall' : 'Interior wall', width: L, height: H, depth: t, materials: mats(spec.materials, cmu ? 'masonry' : 'walls'), notes: spec.notes });

    for (const o of ops) {
      const og = new THREE.Group();
      g.add(og);
      if (o.type === 'screen') IB.screenOpening(og, ctx, I, o, t);
      else if (cmu || (vaulted && spec.exterior)) masonryOpening(og, M, o, t, cmu && spec.exterior ? cfg.palette.exteriorFoam?.out : 0);
      else F.opening(og, ctx, o, t);
      if (!spec.exterior && o.type !== 'opening' && o.casing !== false) backCasing(og, M, o, t);
      if (o.type === 'door') doorLeaf(og, ctx, o, t);
      if (o.type === 'door' && o.bottom > 0) addBox(og, M.frame, o.start, o.bottom - 1.25, -t - 1, o.width, 1.25, t + 1.5); // the threshold of a door up a step
      if (spec.exterior && roof && !cmu && !vaulted && o.type !== 'opening' && o.type !== 'screen') exteriorTrim(og, M, o, t);
      const kind = o.type === 'window' ? (o.kind || 'Window') : o.type === 'screen' ? 'Screened opening' : o.type === 'opening' ? 'Cased opening' : { swing: 'Hinged door', pair: 'Pair of hinged doors', pocket: 'Pocket door', bypass: 'Bypass (sliding) doors', slider: 'Sliding glass door', bifold: 'Bifold doors' }[o.door] || 'Doorway';
      tag(og, {
        id: o.id, type: kind, wall: spec.id, width: o.width, height: o.height, bottom: o.bottom || undefined,
        materials: mats(o.materials, { window: 'windows', door: 'doors' }[o.type]),
        notes: `Starts ${fmtIn(o.at)} from the ${trueDir(endA)} end of the wall.${o.from ? ` (From the ${o.from} plan.)` : ''}${o.notes ? ' ' + o.notes : ''}`,
      });
      label(og, `${o.id} · ${fmtIn(o.width)}`, o.start + o.width / 2, o.bottom + o.height / 2, 1);
    }

    // baseboards on finished faces, broken at doorways
    if (cfg.style?.baseboard !== false && !cmu) {
      const doors = ops.filter((o) => o.bottom === 0).map((o) => [o.start, o.start + o.width]);
      for (const [a, b] of freeIntervals(L, doors)) {
        addBox(fin, M.trim, a, 0, 0, b - a, 4.5, 0.6, { cast: false });
        if (!spec.exterior) addBox(fin, M.trim, a, 0, -t - 0.6, b - a, 4.5, 0.6, { cast: false });
      }
    }

    if (spec.exterior) {
      const [nx, nz] = fr.normal;
      const center = new THREE.Vector3((spec.x0 + spec.x1) / 2, H / 2, (spec.z0 + spec.z1) / 2);
      center.x += (nx * t) / 2;
      center.z += (nz * t) / 2;
      walls.push({ name: spec.id, group: g, center, normal: new THREE.Vector3(nx, 0, nz) });
    }
  }
  for (const o of imported) if (!o.used) console.warn(`No house wall found for ${o.from} opening ${o.id}`);

  // metal corner flashing on the outside corners of the dark siding (a clad block wall, or
  // the band of it carried up the second floor): an L of formed metal, 4″ each way, in the
  // siding's colour, from the stone cap (or the ground) up to the top of the siding. A corner
  // is where the outside face of a wall along z lines up with the end of one along x.
  if (cladRuns.length) {
    M.cornerFlash ??= std(shade(cfg.palette.cmuClad || '#34383c', -0.02), 0.45, 0.35);
    const W = 4, d = 0.375;
    for (const A of cladRuns.filter((r) => r.along === 'x')) for (const B of cladRuns.filter((r) => r.along === 'z')) {
      const oz = A.out[1], ox = B.out[0];
      for (const p of [A.a, A.b]) {
        if (Math.abs(B.a[0] - p[0]) > 1) continue;
        const near = Math.abs(B.a[1] - p[1]) < Math.abs(B.b[1] - p[1]) ? B.a : B.b, far = near === B.a ? B.b : B.a;
        if (Math.abs(near[1] - p[1]) > A.t + 1.5 || Math.sign(far[1] - p[1]) !== -oz) continue;
        const other = p === A.a ? A.b : A.a;
        if (Math.sign(other[0] - p[0]) !== -ox) continue;
        const y0 = Math.max(A.y0, B.y0), y1 = Math.min(A.y1, B.y1), s = Math.max(A.s, B.s);
        if (y1 <= y0) continue;
        const cx = p[0] + ox * s, cz = p[1] + oz * s;
        const cg = new THREE.Group(), fl = new THREE.Group();
        cg.add(fl);
        finish.push(fl);
        const lo = (c, o, a, b) => Math.min(c + o * a, c + o * b);
        addBox(fl, M.cornerFlash, lo(cx, ox, -W, d), y0, lo(cz, oz, 0, d), W + d, y1 - y0, d); // on the wall along x
        addBox(fl, M.cornerFlash, lo(cx, ox, 0, d), y0, lo(cz, oz, -W, d), d, y1 - y0, W + d); // on the wall along z
        tag(fl, { id: 'Corner flashing', type: 'Outside corner trim', height: y1 - y0, materials: ['cornerFlashing'],
          notes: `Formed metal outside corner, ${fmtIn(W)} each way, in the siding's colour, ${fmtIn(y1 - y0)} tall; the siding runs into it.` });
        root.add(cg);
        walls.push({ name: 'corner', group: cg, center: new THREE.Vector3(cx, (y0 + y1) / 2, cz), normal: new THREE.Vector3(-ox, 0, -oz).normalize() }); // (inward, like the walls)
      }
    }
  }

  // white corner boards on the outside corners; each is cut away like a wall
  if (roof) {
    for (const [cx, cz, sx, sz] of cfg.roof.corners || []) {
      const cg = new THREE.Group(), board = new THREE.Group();
      const top = roof.heightAt(cx + sx, cz + sz) - (roof.under ?? 0), w = 6.5;
      cg.add(board);
      finish.push(board);
      addBox(board, M.exteriorTrim, sx > 0 ? cx - w : cx - 1.4, 0, sz > 0 ? cz - w : cz - 1.4, w + 1.4, top, w + 1.4);
      root.add(cg);
      walls.push({ name: 'corner', group: cg, center: new THREE.Vector3(cx, H / 2, cz), normal: new THREE.Vector3(-sx, 0, -sz).normalize() });
    }
  }

  // stone steps on the ground: [x0, z0, x1, z1, top] (plan inches, top relative to the floor)
  if (cfg.crawl && !cfg.isUpper) buildCrawl(root, cfg.crawl, tag);
  if (cfg.slabWork && focus === 'level:0') buildSlabWork(root, cfg.slabWork, tag);
  if (!cfg.isUpper) buildHandrails(root, cfg.handrails, M, tag);
  for (const s of cfg.stoneSteps || []) {
    if (s.material === 'deck') {
      // a framed platform or step, boarded top and skirt
      M.deckBoards ??= new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, map: woodTexture(cfg.palette.deckBoards || '#8d8378', 5.5) });
      const [x0, z0, x1, z1] = s.box;
      tag(addBox(root, M.deckBoards, x0, grade - 0.6, z0, x1 - x0, s.top - grade + 0.6, z1 - z0), { id: s.id, type: s.type || 'Platform', width: x1 - x0, depth: z1 - z0, height: s.top - grade, materials: s.materials, notes: s.notes });
      continue;
    }
    if (s.material === 'concrete') {
      const [x0, z0, x1, z1] = s.box;
      tag(addBox(root, M.stoneStep, x0, grade - 0.6, z0, x1 - x0, s.top - grade + 0.6, z1 - z0), { id: s.id, type: s.type || 'Concrete pad', width: x1 - x0, depth: z1 - z0, height: s.top - grade, materials: s.materials, notes: s.notes });
      continue;
    }
    const [x0, z0, x1, z1] = s.box;
    // (where the ground is raised, down to just below it)
    const y0 = cfg.grading ? Math.max(grade - 0.6, Math.min(s.top - 8, ...[[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => groundAt(cfg, x, z, { cut: false }) - 5))) : grade - 0.6;
    tag(addBox(root, M.stoneStep, x0, y0, z0, x1 - x0, s.top - y0, z1 - z0), { id: s.id, type: s.type || 'Stone step', width: z1 - z0, depth: x1 - x0, height: s.top - y0, materials: s.materials, notes: s.notes });
  }

  // fireplaces: a masonry mass x0–x1 × z0–z1 (z1 = the face toward the room, `facing`
  // 'south' only for now) from the footing up to `height`, with the firebox open to the
  // room, a hearth in front of it, and a chimney stack { x0, x1, z0, z1, top } above;
  // masonry: 'riverStone' (default) or 'brick'
  for (const fp of cfg.fireplaces || []) {
    const g = new THREE.Group();
    root.add(g);
    const { x0, x1, z0, z1 } = fp, fb = fp.firebox, top = fp.height ?? H, gb = grade - 0.6, B = fp.masonry === 'brick' ? M.brick : M.riverStone;
    const stone = (...a) => worldUV(addBox(g, B, ...a));
    const fx0 = (x0 + x1) / 2 - fb.width / 2, fx1 = fx0 + fb.width, fz = z1 - fb.depth, fy = fb.bottom ?? 0, fh = fy + fb.height;
    stone(x0, gb, z0, x1 - x0, top - gb, fz - z0); // behind the firebox
    stone(x0, gb, fz, fx0 - x0, top - gb, z1 - fz); // either side
    stone(fx1, gb, fz, x1 - fx1, top - gb, z1 - fz);
    stone(fx0, fh, fz, fb.width, top - fh, z1 - fz); // over the opening
    stone(fx0, gb, fz, fb.width, fy - gb, z1 - fz); // under the firebox floor
    // sooty firebrick lining
    const L0 = 0.5;
    addBox(g, M.firebox, fx0, fy, fz, fb.width, fb.height, L0, { cast: false });
    addBox(g, M.firebox, fx0, fy, fz + L0, L0, fb.height, fb.depth - L0, { cast: false });
    addBox(g, M.firebox, fx1 - L0, fy, fz + L0, L0, fb.height, fb.depth - L0, { cast: false });
    addBox(g, M.firebox, fx0 + L0, fh - L0, fz + L0, fb.width - 2 * L0, L0, fb.depth - L0, { cast: false });
    addBox(g, M.firebox, fx0 + L0, fy, fz + L0, fb.width - 2 * L0, 0.25, fb.depth - L0, { cast: false });
    if (fp.hearth) {
      const hw = fp.hearth.width ?? fb.width + 24;
      addBox(g, M.stoneStep, (x0 + x1) / 2 - hw / 2, fy, z1, hw, fp.hearth.thickness ?? 1, fp.hearth.depth);
    }
    const c = fp.chimney;
    if (c) {
      stone(c.x0, top, c.z0, c.x1 - c.x0, c.top - top, c.z1 - c.z0);
      addBox(g, M.stoneStep, c.x0 - 1.5, c.top, c.z0 - 1.5, c.x1 - c.x0 + 3, 3, c.z1 - c.z0 + 3); // concrete crown
      addBox(g, M.firebox, (c.x0 + c.x1) / 2 - 5, c.top + 3, (c.z0 + c.z1) / 2 - 5, 10, 4, 10); // flue tile
    }
    tag(g, { id: fp.id || 'Fireplace', type: fp.type || 'Fireplace', width: x1 - x0, depth: z1 - z0, materials: fp.materials, notes: fp.notes });
    label(g, fp.id || 'Fireplace', (x0 + x1) / 2, fh + 6, z1 + 2);
  }

  // control joints sawn in a concrete floor slab: { from: [x, z], to: [x, z] }
  for (const j of cfg.slabJoints || []) {
    const [x0, z0] = j.from, [x1, z1] = j.to;
    const jg = new THREE.Group();
    jg.position.set(x0, 0, z0);
    jg.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    addBox(jg, M.slabJoint, 0, 0, -0.125, Math.hypot(x1 - x0, z1 - z0), 0.04, 0.25, { cast: false });
    root.add(jg);
    tag(jg, { id: j.id || 'Control joint', type: 'Control joint in the slab', length: Math.hypot(x1 - x0, z1 - z0), notes: j.notes });
  }

  // ---------- fixtures ----------
  for (const it of cfg.fixtures || []) {
    let g;
    if (it.kind === 'cornerShower') {
      g = new THREE.Group();
      g.position.set(it.x, 0, it.z);
      g.rotation.y = CORNER_ROT[it.corner] ?? 0;
      HF.cornerShower(g, ctx, it.size, it);
    } else if (it.kind === 'tank') {
      g = new THREE.Group();
      g.position.set(it.x, it.bottom ?? 0, it.z);
      HF.tank(g, ctx, it.width, it.height, it);
    } else if (it.kind === 'box') {
      // world-aligned: width runs east–west, depth north–south
      g = new THREE.Group();
      g.position.set(it.x, 0, it.z);
      HF.box(g, ctx, it.width, it.height, it.depth, it.bottom ?? 0, it);
    } else {
      g = placeFootprint(it.x, it.z, it.width, it.depth, it.facing || 'south');
      if (it.kind === 'toilet') HF.toilet(g, ctx, it.width, it.depth);
      else if (it.kind === 'vanity') HF.vanity(g, ctx, it.width, it.depth, it);
      else if (it.kind === 'laundry') HF.laundry(g, ctx, it.width, it.depth, it.height, it.unit);
      else if (it.kind === 'cabinet') F.tallCabinet(g, ctx, it.width, it.height, it.depth, 4, { fronts: 'doors', ...it });
      else if (IB.KINDS.has(it.kind)) IB.fixture(g, ctx, I, { ceiling: CH, ...it });
      if (it.kind === 'awning') g.name = 'awning'; // the viewer's Awnings checkbox finds them by name
    }
    if (it.raise) g.position.y += it.raise; // on a raised floor
    if (it.hvac === true) g.userData.hvac = true; // (stays solid in the Heating view)
    root.add(g);
    const size = it.kind === 'cornerShower' ? { width: it.size, depth: it.size } : { width: it.width, depth: it.depth, height: it.height };
    tag(g, { id: it.id, type: it.type, code: it.code, ...size, bottom: it.bottom || undefined, materials: it.materials, notes: it.notes });
    if (it.label !== false) {
      g.updateMatrixWorld(true);
      const c = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3());
      const l = label(root, it.label || it.id, c.x, it.kind === 'cornerShower' ? 40 : (it.bottom ?? 0) + (it.height ?? 30) + 3, c.z);
      l.userData.owner = g;
      if (it.kind === 'awning') l.userData.heights = [l.position.y, it.bottom - 14]; // over it; and under it, clear of its slope mark on the side elevations
    }
  }

  // ---------- structural steel ----------
  for (const b of cfg.beams || []) {
    const [x0, z0] = b.from, [x1, z1] = b.to;
    const len = Math.hypot(x1 - x0, z1 - z0);
    const g = new THREE.Group();
    const bottom = b.bottom ?? H - b.depth; // default: top at the ceiling
    g.position.set(x0, bottom, z0);
    g.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    HF.steelBeam(g, ctx, len, b.depth, b.flange);
    root.add(g);
    tag(g, { id: b.id, type: b.type || 'Steel beam', length: len, width: b.flange, height: b.depth, bottom, materials: mats(b.materials, 'steel'), notes: b.notes });
    label(g, `${b.id} · ${fmtIn(b.flange)} × ${fmtIn(b.depth)}`, len / 2, -3, 0);
  }

  // ---------- skylights (cfg.skylights: [x0, z0, x1, z1] plan rectangles under the roof) ----------
  // On the roof: a dark curb frame and glass lying on the slope. Under a vaulted ceiling: the
  // light well's opening, a frame and bright sky glass just below the ceiling.
  if (roof && cfg.skylights?.length) {
    const quad = (parent, mat, x0, z0, x1, z1, y) => {
      const pts = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [x, y(x, z), z]);
      const pos = [...pts[0], ...pts[1], ...pts[2], ...pts[0], ...pts[2], ...pts[3]];
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      parent.add(m);
      return m;
    };
    M.skyGlassOut ??= new THREE.MeshStandardMaterial({ color: '#33414d', roughness: 0.06, metalness: 0.55, side: THREE.DoubleSide });
    M.skyGlassIn ??= new THREE.MeshStandardMaterial({ color: '#e4eef7', roughness: 0.3, emissive: '#dbe8f5', emissiveIntensity: 0.9, side: THREE.DoubleSide });
    M.skyFrame ??= Object.assign(M.frame.clone(), { side: THREE.DoubleSide });
    const top = (x, z) => roof.heightAt(x, z);
    // a rectangular ring (outer and inner plan rectangles [x0, z0, x1, z1]) from yb(x, z) up
    // to yt(x, z): walls inside and out, and a top
    const ring = (parent, mat, o, n, yb, yt) => {
      const cs = (r) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
      const O = cs(o), I = cs(n), pos = [];
      const v = ([x, z], y) => [x, y(x, z), z];
      const q = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let j = 0; j < 4; j++) {
        const j2 = (j + 1) % 4;
        q(v(O[j], yb), v(O[j2], yb), v(O[j2], yt), v(O[j], yt));
        q(v(I[j], yb), v(I[j2], yb), v(I[j2], yt), v(I[j], yt));
        q(v(O[j], yt), v(O[j2], yt), v(I[j2], yt), v(I[j], yt));
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    for (const [i, [x0, z0, x1, z1]] of cfg.skylights.entries()) {
      const sg = new THREE.Group();
      roof.group.add(sg);
      // a curb: a box of 2×6 framing (1½″ walls) standing CURB above the roof all round the
      // opening, clad in metal flashing the roof's colour; the skylight sits on it, its frame
      // lapping 1″ over the curb, the glass parallel to the roof
      const CURB = 6, cw = 1.5, k = 1;
      const outer = [x0 - cw, z0 - cw, x1 + cw, z1 + cw], inner = [x0, z0, x1, z1];
      ring(sg, M.roofSeam ?? M.skyFrame, outer, inner, (x, z) => top(x, z) - 0.5, (x, z) => top(x, z) + CURB);
      ring(sg, M.skyFrame, [outer[0] - k, outer[1] - k, outer[2] + k, outer[3] + k], [x0 + 1, z0 + 1, x1 - 1, z1 - 1], (x, z) => top(x, z) + CURB - 1, (x, z) => top(x, z) + CURB + 1.5);
      quad(sg, M.skyGlassOut, x0 + 1, z0 + 1, x1 - 1, z1 - 1, (x, z) => top(x, z) + CURB + 1.2);
      tag(sg, { id: `Skylight ${i + 1}`, type: 'Skylight', width: x1 - x0, materials: ['skylight'], notes: `Fixed curb-mounted skylight over a bedroom, about 2′ × 4′, on a ${fmtIn(CURB)} curb (2×6 framing) flashed into the metal roof, with a drywall light well down to the vaulted ceiling.` });
      if (cfg.ceilingFollowsRoof) {
        const cg = new THREE.Group();
        ceiling.add(cg);
        quad(cg, M.skyFrame, x0 - 1.5, z0 - 1.5, x1 + 1.5, z1 + 1.5, (x, z) => ceilingY(x, z) - 0.3);
        quad(cg, M.skyGlassIn, x0, z0, x1, z1, (x, z) => ceilingY(x, z) - 0.6);
        tag(cg, { id: `Skylight ${i + 1}`, type: 'Skylight (from inside)', materials: ['skylight'] });
      }
    }
  }

  // ---------- exposed rafters (cfg.exposedRafters: an open-rafter ceiling under the roof) ----------
  // { x0, x1, z0, z1, spacing, width, depth, beams: [{ from, to, width, depth }], posts: [{ x, z, size }] }:
  // timber rafters across the ridge (along z), just under the roof sheathing, with beams under
  // their ends and posts down to the floor where there is no wall
  if (roof) for (const er of cfg.exposedRafters || []) {
    const eg = new THREE.Group(), T = er.material === 'aluminium' ? I.blackMetal : M.timber, under = (x, z) => roof.heightAt(x, z) - (er.top ?? 4.5); // underside of the sheathing
    root.add(eg);
    const beam = (a, b, w, d) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, d, w), T);
      m.position.copy(A).lerp(B, 0.5);
      // its length along a→b, its depth kept plumb (no roll): x = the direction, z level, y up
      const X = B.clone().sub(A).normalize(), Z = new THREE.Vector3().crossVectors(X, new THREE.Vector3(0, 1, 0));
      if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1);
      Z.normalize();
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, new THREE.Vector3().crossVectors(Z, X), Z));
      m.castShadow = m.receiveShadow = true;
      eg.add(m);
    };
    const d = er.depth ?? 9.25, w = er.width ?? 3.5, sp = er.spacing ?? 24;
    // (er.material 'aluminium': black aluminium, as a pergola; else timber; er.top: inches
    // from the roof surface down to the rafters' tops)
    for (let x = er.x0 + w / 2 + 2; x <= er.x1 - w / 2; x += sp) beam([x, under(x, er.z0) - d / 2, er.z0], [x, under(x, er.z1) - d / 2, er.z1], w, d);
    for (const bm of er.beams || []) {
      const bd = bm.depth ?? 9.25, y = (x, z) => under(x, z) - d - bd / 2;
      beam([bm.from[0], y(...bm.from), bm.from[1]], [bm.to[0], y(...bm.to), bm.to[1]], bm.width ?? 5.5, bd);
    }
    for (const p of er.posts || []) {
      const top = under(p.x, p.z) - d - (er.beams?.[0]?.depth ?? 9.25), sz = p.size ?? 7.5;
      addBox(eg, T, p.x - sz / 2, 0, p.z - sz / 2, sz, top, sz);
    }
    tag(eg, { id: er.id || 'Exposed rafters', type: 'Open-rafter ceiling', materials: er.materials, notes: er.notes });
  }

  // ---------- stairs, guards, LED lighting ----------
  for (const st of cfg.stairs || []) {
    const sg = IB.stair(root, ctx, I, st);
    const n = st.risers ?? Math.round(st.rise / 7.5);
    const ew = st.along === 'x', sw = ew ? st.z1 - st.z0 : st.x1 - st.x0, mid = ew ? (st.z0 + st.z1) / 2 : (st.x0 + st.x1) / 2;
    tag(sg, { id: st.id || 'Stair', type: 'Stair', width: sw, length: Math.abs(st.top - st.bottom), height: st.rise, materials: st.materials,
      notes: `${n} risers of ${fmtIn(st.rise / n)} and ${n - 1} treads of ${fmtIn(Math.abs(st.top - st.bottom) / (n - 1))}, ${fmtIn(sw)} wide.${st.notes ? ' ' + st.notes : ''}` });
    const at = st.bottom + (st.top - st.bottom) * 0.15, arrow = ew ? (st.top < st.bottom ? '←' : '→') : (st.top < st.bottom ? '↑' : '↓');
    label(root, `UP ${arrow}`, ew ? at : mid, 2, ew ? mid : at, 'dimension stair').userData.owner = sg;
  }
  if (cfg.stairLabel) label(root, cfg.stairLabel.text, cfg.stairLabel.at[0], 2, cfg.stairLabel.at[1], 'dimension stair');
  for (const gd of cfg.guards || []) tag(IB.glassGuard(root, I, gd), { id: gd.id || 'Guard', type: gd.style ? 'Railing' : 'Glass guard', height: gd.height ?? 42, materials: gd.materials, notes: gd.notes ?? 'Frameless glass guard on a steel shoe with a slim top rail.' });
  // recessed LED lights: a grid over each room unless it lists its own or has lights: false,
  // plus one point light per room for the light they give
  if (cfg.lighting === 'led') {
    const lg = new THREE.Group();
    root.add(lg);
    for (const r of cfg.rooms || []) {
      if (r.lights === false) continue;
      const outside = (x, z) => !(r.except || []).some((e) => x > e.x0 - 12 && x < e.x1 + 12 && z > e.z0 - 12 && z < e.z1 + 12);
      const pts = r.lights || IB.lightGrid(r, r.lightSpacing ?? 60).filter(([x, z]) => outside(x, z));
      for (const [x, z] of pts) IB.ledLight(lg, I, x, ceilingY(x, z), z, Math.atan((ceilingY(x, z + 1) - ceilingY(x, z - 1)) / 2));
      const [cx, cz] = r.labelAt || [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2], light = new THREE.PointLight('#fff2e0', r.except ? 3.2 : 2.4, 0, 2);
      light.position.set(cx, ceilingY(cx, cz) - 8, cz);
      lg.add(light);
    }
    tag(lg, { id: 'LED lighting', type: 'Recessed LED lights', materials: ['ledLights'], notes: cfg.lightingNotes });
  }

  // ---------- plan dimensions (drawn on the ground; one layer the viewer can hide) ----------
  const dimensions = new THREE.Group();
  dimensions.name = 'dimensions';
  root.add(dimensions);
  for (const dm of cfg.dimensions || []) {
    const [x0, z0] = dm.from, [x1, z1] = dm.to;
    const len = Math.hypot(x1 - x0, z1 - z0);
    const g = new THREE.Group();
    g.position.set(x0, grade, z0);
    g.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    dimensions.add(g);
    addBox(g, M.dimension, 0, -0.4, -0.4, len, 0.3, 0.8, { cast: false, receive: false });
    for (const e of [0, len]) {
      const tick = addBox(g, M.dimension, -0.4, -0.4, -6, 0.8, 0.3, 12, { cast: false, receive: false });
      tick.position.x = e;
      tick.rotation.y = Math.PI / 4;
    }
    tag(g, { id: dm.text, type: 'Plan dimension', width: len, notes: dm.notes });
    label(g, dm.text, len / 2, 1, 0, `dimension${dm.estimate ? ' estimate' : ''}`);
  }

  // ---------- decks (framing is a separate line drawing the viewer can toggle) ----------
  const deckFraming = buildDecks(root, ctx, cfg.decks, tag, label, grade);
  const plumbing = buildPlumbing(root, cfg.plumbing, tag);
  const wiring = buildWiring(root, cfg.wiring, tag);
  const hvac = buildHvac(root, cfg.isUpper ? null : cfg.hvac, tag, { solid: heatView });
  if (deckFraming) framingLayers.push(deckFraming);
  if (roof) {
    const rf = roofFraming(cfg, FM);
    rf.visible = false;
    root.add(rf);
    framingLayers.push(rf);
    tag(rf, { id: 'Roof framing', type: 'Rafters and ceiling joists', materials: cfg.roof.framing ?? ['roofFraming'],
      notes: cfg.roof?.ladder ? `${cfg.roof.rafterDepth > 10 ? '2×12' : '2×10'} rafters ${cfg.roof.rafterSpacing}″ on centre. At each gable end, ladder framing holds the overhang: 2×4s on edge at ${cfg.roof.ladder}″ up the slope, running from the first rafter inside, over the gable wall's rafter (set 3½″ lower for them), out to the outside rafter. Hang each one at its inner end and strap it down at the wall, so the wind cannot lift the overhang. ⚠ Hangers, straps and the ${cfg.roof.rake}″ reach to be confirmed by the engineer.`
        : '2×6 common rafters 24″ on centre from the eaves up to a ridge board, a barge rafter under each rake overhang, and 2×6 ceiling joists across the top plates. ⚠ Spacing and sizes drawn to a typical layout, not designed.' });
  }
  // vault ends standing on a beam rather than a wall: a plate on the beam and studs up to
  // the last truss (over BEAM-2 in the photo)
  for (const v of vaults) for (const e of v.ends || []) {
    if (e.base >= H) continue;
    const gf = gableFraming(FM, [v.x0, (v.x0 + v.x1) / 2, v.x1], e.base, e.z, e.t, (x) => vaultHeight(v, H, x));
    gf.visible = false;
    root.add(gf);
    framingLayers.push(gf);
    tag(gf, { id: `${v.id} end (framing)`, type: 'Wall framing', depth: e.t, materials: ['studFraming'],
      notes: 'Short wall closing the end of the vault: a 2× plate on the beam and 2×4 studs 16″ on centre up to a raked plate under the last truss. ⚠ Stud layout drawn to standard spacing.' });
  }
  // ---------- the level above (cfg.upper): built the same way and set on top of this one ----------
  const U = cfg.upper, Y = U?.floor ?? 0;
  const upperRoom = U && (focus === 'level:2' || (U.rooms || []).some((r) => r.name === focus));
  let up = null;
  if (U && !cfg.isUpper) {
    const ucfg = {
      ...cfg, ...U, id: 'upper', isUpper: true, upper: undefined, twin: undefined, ceilingHeight: U.ceilingHeight, floor: undefined,
      palette: { ...cfg.palette, ...(U.palette || {}) }, surfaces: { ...cfg.surfaces, ...(U.surfaces || {}) }, style: { ...cfg.style, ...(U.style || {}) },
      grade: 0, dimensions: U.dimensions || [], fireplaces: [], slabJoints: [], stoneSteps: [], plumbing: U.plumbing || [], wiring: [], decks: [], beams: [],
      vaults: [], ceilings: [], slopes: [], include: [], environment: undefined, views: undefined, fixtures: U.fixtures || [], stairs: U.stairs || [], guards: U.guards || [],
      roof: cfg.roof && { ...cfg.roof, plate: cfg.roof.plate - Y }, roofLift: Y, footprint: U.footprint || cfg.footprint,
    };
    up = buildHouse(ucfg, upperRoom && focus !== 'level:2' ? focus : null);
    // the second floor's joists (shown with Framing)
    if (U.floorFraming) {
      const ff = floorFraming(FM, U.floorFraming, U.floorHoles || []);
      ff.visible = false;
      root.add(ff);
      framingLayers.push(ff);
      const F = U.floorFraming;
      tag(ff, { id: 'Second floor joists', type: 'Floor framing', depth: F.depth, materials: ['floorJoists'], notes: F.notes });
    }
    up.root.position.y = Y;
    root.add(up.root);
    // the lower roof goes with the main roof (the Roof checkbox and the cut-away hide both)
    if (lowRoof && up.roof) {
      root.remove(lowRoof.group);
      lowRoof.group.position.y = -Y;
      up.roof.group.add(lowRoof.group);
    }
    for (const l of up.labels) l.userData.level = 2;
    labels.push(...up.labels);
    framingLayers.push(...up.framing.layers);
    finish.push(...up.framing.finish);
  }
  const framing = { layers: framingLayers, finish };
  const lift = (w) => ({ ...w, center: w.center.clone().setY(w.center.y + Y) });
  const ceilings = { dimensions, ceiling, ceilingTop: CH, ceilingUpper: up?.ceiling ?? null, ceilingUpperTop: up ? Y + up.ceilingPeak : 0, ceilingPeak };
  const far = 1e5;

  if (insView) {
    if (up?.roof) up.roof.group.visible = false;
    ghostHouse(root, null);
    const insulation = buildInsulation(root, cfg, { tag, label, M, Y, detail: focus === 'insulation:detail' });
    return { root, walls: [], ...ceilings, labels, insulation, level: 'insulation', framing: null, views: { overview: focus === 'insulation' ? cfg.insulationView.view : cfg.insulationView.close }, plumbing: null, wiring: null, hvac: null, ground,
      bounds: { W: bbox.x1 - bbox.x0, D: bbox.z1 - bbox.z0, H: Y + U.height, floor: bbox, y0: 0 } };
  }
  if (heatView) {
    // the heating and cooling system on its own: the house as a faint ghost, each main part labelled
    if (up?.roof) up.roof.group.visible = false;
    ghostHouse(root, hvac);
    for (const p of cfg.hvac) { const [t, at] = supports ? [p.near.label, p.near.at] : [p.label, p.labelAt]; if (t) label(root, t, ...at, `heat ${p.kind}`); }
    return { root, walls: [], ...ceilings, labels, level: 'hvac', framing: null, views: { overview: supports ? cfg.supportView : cfg.heatingView ?? { pos: [700, 330, 640], target: [250, 78, 128] } }, plumbing, wiring, hvac, ground, hills,
      bounds: { W: bbox.x1 - bbox.x0, D: bbox.z1 - bbox.z0, H: Y + U.height, floor: bbox, y0: 0 } };
  }
  if (focus === 'level:0') {
    // the crawl space: cut just under the first floor's subfloor, looking down on the floor
    // framing, the slab and the drains, each drain labelled (its `label`, at `labelAt`)
    if (up?.roof) up.roof.group.visible = false;
    for (const r of cfg.plumbing || []) if (r.label) label(root, r.label, ...r.labelAt, 'crawl');
    // (or, on a slab, the slab itself with the trenches cut for them: cfg.slabWork)
    const y0 = cfg.crawl ? cfg.crawl.slab : cfg.slabWork.bottom;
    return { root, walls, ...ceilings, labels, clip: { x0: -far, x1: far, z0: -far, z1: far, y1: cfg.crawl ? -cfg.crawl.deck + 0.05 : cfg.slabWork.top + 0.02 }, level: 'crawl', floor: 1, framing: null, plumbing, wiring, hvac, ground, hills,
      bounds: { W: bbox.x1 - bbox.x0, D: bbox.z1 - bbox.z0, H: -y0, floor: bbox, y0 } };
  }
  if (focus === 'level:1' || focus === 'level:2') {
    // one floor of the building: everything above (or below) it is clipped away
    const two = focus === 'level:2';
    if (up?.roof) up.roof.group.visible = false;
    const clip = { x0: -far, x1: far, z0: -far, z1: far, ...(two ? { y0: Y - 3 } : { y1: CH + 2 }) };
    return { root, walls: two ? up.walls.map(lift) : walls, ...ceilings, labels, clip, level: two ? 2 : 1, floor: two ? 2 : 1, framing, plumbing, wiring, hvac, ground, hills,
      views: two ? undefined : cfg.views, bounds: { W: bbox.x1 - bbox.x0, D: bbox.z1 - bbox.z0, H: two ? U.height : CH, floor: bbox, y0: two ? Y : 0 } };
  }
  if (upperRoom) {
    // a room upstairs: the upper level's own cut-down view, lifted into place
    if (up?.roof) up.roof.group.visible = false;
    return { root, walls: up.walls.map(lift), ...ceilings, labels, clip: { ...up.clip, y0: Y - 3 }, floor: 2, framing, plumbing, wiring, hvac,
      views: up.views, bounds: { ...up.bounds, y0: Y } }; // (the viewer lifts views to the level's floor)
  }
  if (focus) {
    if (roof) roof.group.visible = false; // single-room views have no roof
    if (up?.roof) up.roof.group.visible = false;
    const f = focusRoom(cfg, focus, { root, ceiling, labels, wallGroups, label, H: CH });
    return { ...f, ...ceilings, clip: U ? { ...f.clip, y1: CH + 2 } : f.clip, floor: U ? 1 : undefined, plumbing, wiring, hvac, framing };
  }
  const top = up?.roof ? { group: up.roof.group, top: up.roof.top + Y, footprint: cfg.footprint } : roof && { group: roof.group, top: roof.top + 6, footprint: cfg.footprint };
  const result = { root, walls: [...walls, ...(up ? up.walls.map(lift) : [])], ...ceilings, labels, framing, plumbing, wiring, hvac, ground, hills, roof: top, views: cfg.views,
    bounds: { W: bbox.x1 - bbox.x0, D: bbox.z1 - bbox.z0, H: U ? Y + U.height : H, floor: bbox, y0: 0 } };

  // ---------- more houses beside this one (cfg.twins: [{ config, gap }], or cfg.twin) ----------
  // Built the same way, moved `gap` inches to the east, and merged in: its walls, labels,
  // ceilings, roof, framing, plumbing and dimensions join this house's so every viewer
  // toggle works on both. Each house gets its version label on the ground in front.
  const versionLabel = (text, x) => label(root, `<b>${text}</b>`, x, grade, bbox.z1 + 96, 'version');
  const twins = cfg.twins || (cfg.twin ? [cfg.twin] : []);
  let next = bbox.x1;
  result.twinOffsets = [];
  if (twins.length && !cfg.isTwin && !cfg.isUpper) versionLabel(cfg.versionLabel || 'Version 1', (bbox.x0 + bbox.x1) / 2);
  for (const tw of cfg.isTwin || cfg.isUpper ? [] : twins) {
    const off = next + tw.gap - bbox.x0;
    const t = buildHouse({ ...tw.config, isTwin: true }, null);
    t.root.position.x = off;
    // a house with its floor higher above the ground stands that much higher (one ground for all)
    const lift = grade - (tw.config.grade ?? 0);
    t.root.position.y = lift;
    root.add(t.root);
    // move one of its layers in with ours, keeping it where it is
    const adopt = (into, obj) => {
      if (!into || !obj) return;
      const w = new THREE.Group();
      w.position.set(off, lift, 0);
      into.add(w);
      w.add(obj);
    };
    adopt(ceiling, t.ceiling);
    adopt(result.ceilingUpper, t.ceilingUpper);
    adopt(result.roof?.group, t.roof?.group);
    adopt(dimensions, t.dimensions);
    adopt(plumbing, t.plumbing);
    adopt(wiring, t.wiring);
    if (t.hvac) {
      if (!result.hvac) { result.hvac = new THREE.Group(); result.hvac.visible = false; root.add(result.hvac); }
      t.hvac.visible = true; // (the group it moves into is what the checkbox shows)
      adopt(result.hvac, t.hvac);
    }
    result.walls.push(...t.walls.map((w) => ({ ...w, center: w.center.clone().setX(w.center.x + off).setY(w.center.y + lift) })));
    labels.push(...t.labels);
    framingLayers.push(...t.framing.layers);
    finish.push(...t.framing.finish);
    if (result.roof && t.roof) result.roof.footprint = [...result.roof.footprint, ...t.roof.footprint.map(([a, b, c, d]) => [a + off, b, c + off, d])];
    const tb = t.bounds.floor, all = { ...result.bounds.floor, x1: Math.max(result.bounds.floor.x1, tb.x1 + off) };
    result.bounds = { ...result.bounds, W: all.x1 - all.x0, floor: all };
    hills.push(...(t.hills || []));
    if (ground) {
      ground.geometry.dispose();
      ground.geometry = new THREE.PlaneGeometry(all.x1 - all.x0 + 2 * gm, all.z1 - all.z0 + 2 * gm).rotateX(-Math.PI / 2);
      ground.position.x = (all.x0 + all.x1) / 2;
    }
    result.twinOffsets.push(off);
    next = tb.x1 + off;
    versionLabel(tw.config.versionLabel || `Version ${result.twinOffsets.length + 1}`, off + (tb.x0 + tb.x1) / 2);
  }
  return result;
}

// Cut the model down to one room (plus any rooms listed in its `with`): the clip box reaches through the walls around it
// (but not past them), and those walls become the ones that cut away.
function focusRoom(cfg, name, { root, ceiling, labels, wallGroups, label, H }) {
  const find = (n) => {
    const rm = cfg.rooms.find((x) => x.name === n);
    if (!rm) throw new Error(`No room named "${n}" in the house plan`);
    return rm;
  };
  // a room open to another (no wall between them) can show both: with: ['Other room']
  const own = find(name), all = [own, ...(own.with || []).map(find)];
  const r = { x0: Math.min(...all.map((a) => a.x0)), x1: Math.max(...all.map((a) => a.x1)), z0: Math.min(...all.map((a) => a.z0)), z1: Math.max(...all.map((a) => a.z1)), views: own.views };
  const overlaps = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0) > 1;
  const li = (w) => (w.exterior && cfg.insideFoam ? cfg.insideFoam.depth + cfg.insideFoam.strap + cfg.insideFoam.board : 0); // (an outside wall's lining, inside)
  const sides = {
    north: { inward: [0, 1], edge: [r.x0, r.z0, r.x1, r.z0], find: (w) => Math.abs(w.z1 + li(w) - r.z0) < 0.5 && overlaps(w.x0, w.x1, r.x0, r.x1), t: (w) => w.z1 - w.z0 + li(w) },
    south: { inward: [0, -1], edge: [r.x0, r.z1, r.x1, r.z1], find: (w) => Math.abs(w.z0 - li(w) - r.z1) < 0.5 && overlaps(w.x0, w.x1, r.x0, r.x1), t: (w) => w.z1 - w.z0 + li(w) },
    west: { inward: [1, 0], edge: [r.x0, r.z0, r.x0, r.z1], find: (w) => Math.abs(w.x1 + li(w) - r.x0) < 0.5 && overlaps(w.z0, w.z1, r.z0, r.z1), t: (w) => w.x1 - w.x0 + li(w) },
    east: { inward: [-1, 0], edge: [r.x1, r.z0, r.x1, r.z1], find: (w) => Math.abs(w.x0 - li(w) - r.x1) < 0.5 && overlaps(w.z0, w.z1, r.z0, r.z1), t: (w) => w.x1 - w.x0 + li(w) },
  };
  const margin = {};
  const walls = [];
  for (const [side, s] of Object.entries(sides)) {
    const found = cfg.walls.filter(s.find);
    // stop just inside the wall's far face so nothing from the next room shows; open sides are cut at the room edge
    // (outside walls whole, so their outside face closes the box)
    margin[side] = found.length ? Math.max(...found.map(s.t)) + (found.every((w) => w.exterior) ? 0.05 : -0.05) : 0;
    // and far enough to keep a fireplace built into the wall whole
    for (const fp of cfg.fireplaces || []) if (side === 'north' && Math.abs(fp.z1 - r.z0) < 0.5 && overlaps(fp.x0, fp.x1, r.x0, r.x1)) margin[side] = Math.max(margin[side], r.z0 - fp.z0 + 0.05);
    const [x0, z0, x1, z1] = s.edge;
    const len = Math.hypot(x1 - x0, z1 - z0);
    const center = new THREE.Vector3((x0 + x1) / 2, H / 2, (z0 + z1) / 2);
    for (const w of found) walls.push({ name: w.id, group: wallGroups.get(w), center, normal: new THREE.Vector3(s.inward[0], 0, s.inward[1]) });
    if (found.length) label(root, `${capDir(side)} wall · ${fmtFtIn(len)}`, center.x + s.inward[0] * 2, H - 6, center.z + s.inward[1] * 2, 'wall').userData.owner = wallGroups.get(found[0]);
    else label(root, `Open to ${trueDir(side)} · ${fmtFtIn(len)}`, center.x, 2, center.z, 'wall');
  }
  const clip = { x0: r.x0 - margin.west, x1: r.x1 + margin.east, z0: r.z0 - margin.north, z1: r.z1 + margin.south };
  // the house's camera presets are for the whole building; by default a room's eye
  // view looks from its south-west corner to the far corner, and a room can set its own
  return { root, walls, ceiling, labels, clip, views: { eye: { pos: [r.x0 + 10, 64, r.z1 - 10], target: [r.x1, 44, r.z0] }, ...r.views }, bounds: { W: r.x1 - r.x0, D: r.z1 - r.z0, H, floor: clip } };
}

// Height the framing of a wall runs up to, along the wall (local x → inches): the
// underside of the roof for a gable or rake end, the vaulted or sloped ceiling for an
// inside wall that closes one, otherwise null (just the top plates at the wall height).
function wallTop(cfg, spec, roof, world, along) {
  const H = cfg.height;
  if (spec.exterior) return roof ? (lx) => Math.max(H, roof.heightAt(...world(lx)) - 5) : null;
  for (const v of cfg.vaults || []) {
    if (along === 'x' && (v.ends || []).some((e) => Math.abs(e.z - spec.z0) < 1 && e.base <= H)) {
      return (lx) => { const x = world(lx)[0]; return x > v.x0 && x < v.x1 ? Math.max(H, vaultHeight(v, H, x)) : H; };
    }
  }
  for (const s of cfg.slopes || []) {
    const e = (s.ends || []).find((e) => along === 'z' && e.x !== undefined && Math.abs(e.x - spec.x0) < 1);
    if (e) return () => Math.max(H, vaultHeight(s.along, H, e.x + e.t));
  }
  return null;
}


// Box whose UVs follow the wall (u = x, v = y), so siding battens line up across boxes.
function sidingBox(parent, mat, x, y, z, w, h, d) {
  const m = addBox(parent, mat, x, y, z, w, h, d, { cast: false });
  const pos = m.geometry.attributes.position, uv = m.geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) + x + w / 2, pos.getY(i) + y + h / 2);
  return m;
}

// A masonry wall as one solid: its elevation (from y0 at the footing up to H, then up
// to topAt(x) under a roof) with the openings cut through, `t` thick in the wall's frame
// (body z ∈ [-t, 0]). One piece, so the blueprint draws no seams across it. mats =
// [outside face, inside face, edges and jambs]; UVs follow the wall (u = x, v = y).
function masonryWall(mats, L, t, y0, H, ops, topAt) {
  const pts = [new THREE.Vector2(0, y0), new THREE.Vector2(L, y0)];
  if (topAt) {
    const prof = [];
    for (let x = L; x >= 0; x -= 3) prof.push(new THREE.Vector2(x, Math.max(H, topAt(x))));
    if (prof[prof.length - 1].x > 0) prof.push(new THREE.Vector2(0, Math.max(H, topAt(0))));
    pts.push(...prof.filter((p, i, a) => i === 0 || i === a.length - 1 || Math.abs(p.y - a[i - 1].y - (a[i + 1].y - p.y)) > 0.01));
  } else pts.push(new THREE.Vector2(L, H), new THREE.Vector2(0, H));
  const shape = new THREE.Shape(pts);
  for (const o of ops) {
    const x0 = o.start, x1 = o.start + o.width, b = o.bottom, h = o.bottom + o.height;
    if (o.points) shape.holes.push(new THREE.Path(o.points.map(([x, y]) => new THREE.Vector2(x, y))));
    else shape.holes.push(new THREE.Path([new THREE.Vector2(x0, b), new THREE.Vector2(x0, h), new THREE.Vector2(x1, h), new THREE.Vector2(x1, b)]));
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false });
  // the lids are one group, the face at z = 0 (outside, here) first: split them
  const [lids, sides] = geo.groups;
  geo.clearGroups();
  geo.addGroup(lids.start, lids.count / 2, 0);
  geo.addGroup(lids.start + lids.count / 2, lids.count / 2, 1);
  geo.addGroup(sides.start, sides.count, 2);
  // the extrusion's own UVs turn the texture on its side on the wall's ends and jambs
  // (vertical siding showed as horizontal lines at the corners): give the sides UVs that
  // follow the wall instead, u across the face and v up it
  const pos = geo.attributes.position, nrm = geo.attributes.normal, uvs = geo.attributes.uv;
  for (let i = sides.start; i < sides.start + sides.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (Math.abs(nrm.getX(i)) > 0.5) uvs.setXY(i, z, y);
    else if (Math.abs(nrm.getY(i)) > 0.5) uvs.setXY(i, x, z);
  }
  const m = new THREE.Mesh(geo, mats);
  // its true edges for the blueprint (the triangulation would add lines between openings):
  // each outline on both faces, and the corners through the wall
  const edges = [];
  for (const loop of [pts, ...shape.holes.map((h) => h.getPoints())]) {
    loop.forEach((p, i) => {
      const q = loop[(i + 1) % loop.length];
      for (const z of [0, t]) edges.push([p.x, p.y, z], [q.x, q.y, z]);
      edges.push([p.x, p.y, 0], [p.x, p.y, t]);
    });
  }
  m.userData.bpEdges = edges;
  m.position.z = -t;
  m.castShadow = m.receiveShadow = true;
  return m;
}

// Give a box UVs from its world position, face by face (x or z along, y up; x, z on top),
// so a texture runs on unbroken from one box to the next.
function worldUV(m) {
  const pos = m.geometry.attributes.position, nrm = m.geometry.attributes.normal, uv = m.geometry.attributes.uv, o = m.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + o.x, y = pos.getY(i) + o.y, z = pos.getZ(i) + o.z;
    const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i));
    uv.setXY(i, ny > 0.5 ? x : nx > 0.5 ? z : x, ny > 0.5 ? z : y);
  }
  return m;
}

// Box whose UVs on every face follow the wall (u = x, v = y), so the block coursing of
// neighbouring boxes lines up (a material array gives each face its own: +x −x +y −y
// +z = inside face, −z = outside face).
function wallBox(parent, mat, x, y, z, w, h, d) {
  const m = addBox(parent, mat, x, y, z, w, h, d, { cast: true });
  const pos = m.geometry.attributes.position, uv = m.geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) + x + w / 2, pos.getY(i) + y + h / 2);
  return m;
}

// A door or window in a concrete block wall: a frame lining the opening through the wall
// (hollow metal at doors, the window's aluminium frame at windows); windows get their
// frame, mullions and glass in the middle of the wall and a precast sill outside.
// ext: insulation and facing outside the wall: the frame's lining runs out through them, and
// the window sits at the block's outside edge, where the foam laps its frame.
function masonryOpening(parent, M, o, t0, ext = 0) {
  const t = t0 + ext;
  const { start: x, width: w, bottom: y, height: h } = o, Fm = M.frame;
  addBox(parent, Fm, x, y + h - 0.75, -t, w, 0.75, t, { cast: false });
  addBox(parent, Fm, x, y, -t, 0.75, h, t, { cast: false });
  addBox(parent, Fm, x + w - 0.75, y, -t, 0.75, h, t, { cast: false });
  if (o.type !== 'window') return;
  addBox(parent, Fm, x, y, -t, w, 0.75, t, { cast: false });
  const fw = 1.75, fd = 4, zw = ext ? -t0 + 2 : -t / 2, fz = zw - fd / 2;
  addBox(parent, Fm, x + 0.75, y + 0.75, fz, fw, h - 1.5, fd);
  addBox(parent, Fm, x + w - 0.75 - fw, y + 0.75, fz, fw, h - 1.5, fd);
  addBox(parent, Fm, x + 0.75 + fw, y + 0.75, fz, w - 1.5 - 2 * fw, fw, fd);
  addBox(parent, Fm, x + 0.75 + fw, y + h - 0.75 - fw, fz, w - 1.5 - 2 * fw, fw, fd);
  const [cols, rows] = o.grid || [1, 1];
  for (let c = 1; c < cols; c++) addBox(parent, Fm, x + (w * c) / cols - 1, y + 0.75 + fw, fz, 2, h - 1.5 - 2 * fw, fd);
  for (let r = 1; r < rows; r++) addBox(parent, Fm, x + 0.75 + fw, y + (h * r) / rows - 1, fz, w - 1.5 - 2 * fw, 2, fd);
  addBox(parent, M.glass, x + 0.75 + fw, y + 0.75 + fw, zw - 0.05, w - 1.5 - 2 * fw, h - 1.5 - 2 * fw, 0.1, { cast: false });
  if (y > 0) addBox(parent, M.stoneStep, x - 2, y - 2.5, -t - 1.5, w + 4, 2.5, t + zw + 1.5); // precast concrete sill
}

// Outside of a window or door in an exterior wall: white casing on the siding, and the
// window's dark exterior frame.
function exteriorTrim(parent, M, o, t) {
  const cw = 3.5, z = -t - 0.6 - 0.75, { start: x, width: w, bottom: y, height: h } = o;
  const T = M.exteriorTrim;
  addBox(parent, T, x - cw, y, z, cw, h + cw, 0.75);
  addBox(parent, T, x + w, y, z, cw, h + cw, 0.75);
  addBox(parent, T, x - cw, y + h, z, w + 2 * cw, cw, 0.75);
  if (o.type === 'window') {
    addBox(parent, T, x - cw - 0.5, y - cw, z - 0.5, w + 2 * cw + 1, cw, 1.25); // sill
    const fz = -t / 2 - 1.6, fw = 1.75, Fm = M.windowFrame;
    addBox(parent, Fm, x, y, fz, fw, h, 0.8);
    addBox(parent, Fm, x + w - fw, y, fz, fw, h, 0.8);
    addBox(parent, Fm, x, y, fz, w, fw, 0.8);
    addBox(parent, Fm, x, y + h - fw, fz, w, fw, 0.8);
    const [cols, rows] = o.grid || [1, 1];
    for (let c = 1; c < cols; c++) addBox(parent, Fm, x + (w * c) / cols - 1, y, fz, 2, h, 0.8);
    for (let r = 1; r < rows; r++) addBox(parent, Fm, x, y + (h * r) / rows - 1, fz, w, 2, 0.8);
  }
}

// Casing on the second face of an interior wall (fixtures.opening trims the inside face).
function backCasing(parent, M, o, t) {
  const cw = 3.5, { start: x, width: w, bottom: y, height: h } = o;
  addBox(parent, M.trim, x - cw, y, -t - 0.75, cw, h + cw, 0.75);
  addBox(parent, M.trim, x + w, y, -t - 0.75, cw, h + cw, 0.75);
  addBox(parent, M.trim, x - cw - 0.5, y + h, -t - 0.9, w + 2 * cw + 1, cw + 0.5, 0.9);
}

function doorLeaf(parent, ctx, o, t) {
  if (o.door === 'pair') {
    // a pair of hinged doors meeting in the middle, hinged at each jamb
    doorLeaf(parent, ctx, { ...o, door: 'swing', width: o.width / 2, hingeSide: 'left' }, t);
    doorLeaf(parent, ctx, { ...o, door: 'swing', start: o.start + o.width / 2, width: o.width / 2, hingeSide: 'right' }, t);
    return;
  }
  const M = ctx.M, x = o.start, w = o.width;
  const lw = w - 1.5, lh = o.height - 0.875, th = 1.75;
  const knob = (p, kx, kz) => {
    const k = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), M.hardware);
    k.position.set(kx, 36, kz);
    p.add(k);
  };
  if (o.door === 'swing') {
    const right = o.hingeSide === 'right', out = o.swing === 'out';
    const pivot = new THREE.Group();
    pivot.name = 'door leaf'; // the blueprint floor plan draws its own (open, with its swing)
    pivot.position.set(right ? x + w - 0.75 : x + 0.75, o.bottom || 0, out ? -t : 0);
    const ang = THREE.MathUtils.degToRad(o.open ?? 80);
    pivot.rotation.y = (right ? 1 : -1) * (out ? -1 : 1) * ang;
    const zf = out ? 0 : -th;
    const x0 = right ? -lw : 0;
    if (o.lites) {
      // glass door: a frame in the door's color around `lites` stacked panes of obscure glass,
      // or clear glass (glass: 'clear', a full-lite entry door; frame: 'fiberglass', a fiberglass
      // border: 5″ stiles and top rail, a 10″ bottom rail, with a raised edge round the glass)
      const mat = o.color ? ctx.color(o.color) : M.door;
      const fg = o.frame === 'fiberglass';
      const stile = fg ? 5 : 4.75, top = fg ? 5 : 4.75, bottom = fg ? 10 : 9, rail = 2.75;
      const pane = o.glass === 'clear' ? (M.doorGlass ??= new THREE.MeshStandardMaterial({ color: '#c9dde4', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false })) : M.obscureGlass;
      const lite = (lh - top - bottom - rail * (o.lites - 1)) / o.lites;
      addBox(pivot, mat, x0, 0, zf, stile, lh, th);
      addBox(pivot, mat, x0 + lw - stile, 0, zf, stile, lh, th);
      for (let i = 0; i <= o.lites; i++) {
        const y = i === 0 ? 0 : bottom + i * lite + (i - 1) * rail;
        addBox(pivot, mat, x0 + stile, y, zf, lw - 2 * stile, i === 0 ? bottom : i === o.lites ? top : rail, th);
        if (i < o.lites) addBox(pivot, pane, x0 + stile, bottom + i * (lite + rail), zf + th / 2 - 0.1, lw - 2 * stile, lite, 0.2, { cast: false });
      }
      if (fg) {
        // the moulded edge round the glass, both faces
        const gw = lw - 2 * stile, gh = lh - top - bottom, b = 0.75;
        for (const z of [zf - 0.25, zf + th]) {
          addBox(pivot, mat, x0 + stile - b, bottom - b, z, gw + 2 * b, b, 0.25, { cast: false });
          addBox(pivot, mat, x0 + stile - b, bottom + gh, z, gw + 2 * b, b, 0.25, { cast: false });
          addBox(pivot, mat, x0 + stile - b, bottom, z, b, gh, 0.25, { cast: false });
          addBox(pivot, mat, x0 + stile + gw, bottom, z, b, gh, 0.25, { cast: false });
        }
      }
    } else addBox(pivot, M.door, x0, 0, zf, lw, lh, th);
    const kx = right ? -lw + 2.75 : lw - 2.75;
    knob(pivot, kx, zf - 1);
    knob(pivot, kx, zf + th + 1);
    parent.add(pivot);
  } else if (o.door === 'bifold') {
    // two pairs of bifold leaves meeting in the middle, each pair folded open `open`
    // degrees toward the room side (local +z); louvered leaves get horizontal slats
    const leaf = (g) => {
      const lw2 = (w - 1.5) / 4 - 0.125, h2 = lh, th2 = 1.125;
      if (!o.louvered) { addBox(g, M.door, 0, 0, -th2 / 2, lw2, h2, th2); return; }
      addBox(g, M.door, 0, 0, -th2 / 2, 2.25, h2, th2);
      addBox(g, M.door, lw2 - 2.25, 0, -th2 / 2, 2.25, h2, th2);
      addBox(g, M.door, 2.25, 0, -th2 / 2, lw2 - 4.5, 3.5, th2);
      addBox(g, M.door, 2.25, h2 - 3, -th2 / 2, lw2 - 4.5, 3, th2);
      addBox(g, M.door, 2.25, h2 / 2 - 1.5, -th2 / 2, lw2 - 4.5, 3, th2); // lock rail
      for (let y = 4.25; y < h2 - 3.5; y += 1.6) if (Math.abs(y - h2 / 2) > 2.2) {
        const s = addBox(g, M.door, 2.25, y, -0.6, lw2 - 4.5, 0.25, 1.2, { cast: false });
        s.rotation.x = -0.5;
      }
      return lw2;
    };
    const lw2 = (w - 1.5) / 4 - 0.125, ang = THREE.MathUtils.degToRad(o.open ?? 0);
    for (const side of [1, -1]) {
      const pair = new THREE.Group();
      pair.position.set(side > 0 ? x + 0.75 : x + w - 0.75, 0, -1);
      pair.scale.x = side;
      const a = new THREE.Group();
      a.rotation.y = -ang;
      leaf(a);
      const b = new THREE.Group();
      b.position.set(lw2 * Math.cos(ang), 0, lw2 * Math.sin(ang));
      b.rotation.y = ang;
      leaf(b);
      knob(b, lw2 - 1.5, 0.9);
      pair.add(a, b);
      parent.add(pair);
    }
  } else if (o.door === 'bypass') {
    const pw = lw / 2 + 1;
    addBox(parent, M.door, x + 0.75, 0, -t / 2 - 1.5, pw, lh, 1.25);
    addBox(parent, M.door, x + w - 0.75 - pw, 0, -t / 2 + 0.25, pw, lh, 1.25);
  } else if (o.door === 'slider') {
    // sliding patio door: two glass panels in white frames, one fixed and one sliding
    const pw = (w - 1.5) / 2 + 1, fh = o.height - 0.75;
    for (const [px, pz] of [[x + 0.75, -t / 2 - 1.75], [x + w - 0.75 - pw, -t / 2 + 0.25]]) {
      addBox(parent, M.trim, px, 0, pz, 2.75, fh, 1.5);
      addBox(parent, M.trim, px + pw - 2.75, 0, pz, 2.75, fh, 1.5);
      addBox(parent, M.trim, px + 2.75, 0, pz, pw - 5.5, 3.5, 1.5);
      addBox(parent, M.trim, px + 2.75, fh - 2.75, pz, pw - 5.5, 2.75, 1.5);
      addBox(parent, M.glass, px + 2.75, 3.5, pz + 0.7, pw - 5.5, fh - 6.25, 0.1, { cast: false });
    }
  } else if (o.door === 'pocket') {
    // shown open: slid into the wall, with the edge you take hold of standing out of it
    const left = o.hingeSide !== 'right', out = 5, zf = -t / 2 - 0.6875;
    addBox(parent, M.door, left ? x + 0.75 : x + w - 0.75 - out, 0.25, zf, out, lh - 0.25, 1.375);
    for (const z of [zf - 0.1, zf + 1.375]) addBox(parent, M.hardware, (left ? x + 0.75 + out - 2.75 : x + w - 0.75 - out + 1.25), 34, z, 1.5, 5, 0.1, { cast: false });
  }
}
