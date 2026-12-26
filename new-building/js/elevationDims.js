import * as THREE from 'three';
import { gableGeometry } from './roofBuilder.js';
import { fmtFt } from './units.js';

// Height dimensions for the blueprint elevations (the Dimensions checkbox), drawn as on an
// architect's sheet: close strings of dimensions beside the building, the figures small and
// turned along their lines, and named levels (1st floor, ceiling, roof peak…) past the last
// one. Everything is worked out from the config the model is built from, in inches from the
// finished first floor. Each function returns { cols, levels }: `cols` are the strings,
// nearest the house first, each a list of [from, to]; `levels` are [height, name].
const col = (...list) => list.filter(([a, b]) => b - a > 0.5);
const sheet = (cols, levels) => ({ cols: cols.filter((c) => c.length), levels });

// the outside wall of the upper floor the dimensions stand beside: where its roof starts
// (`eave`, the roof's surface over the wall's outside face) and how high it is inside
function wallHeights(cfg, side) {
  const g = gableGeometry(cfg.roof), alongX = cfg.roof.ridge !== 'z';
  const low = alongX ? 'north' : 'west', out = side === low ? -1 : 1;
  const s = g.slopes.find((q) => q.out === out), base = Math.min(...g.slopes.map((q) => q.h(q.wall)));
  const eave = s.h(s.wall);
  return { eave, inside: cfg.upper.floor + cfg.upper.height + eave - base, ridge: g.ridgeY };
}

// The ground beside the house: the finished ground at the wall, and the existing ground
// where the house's ground is filled up over it.
const grounds = (cfg) => ({ low: cfg.grade ?? 0, wall: cfg.grading?.wall ?? cfg.grade ?? 0 });

// `beside` is the plan side of the house the dimensions stand on, `facing` the side that
// is looked at. For a view square on to an eave wall the wall is that one; for a gable
// end it is the eave wall on the side of the dimensions.
export function buildingHeights(cfg, facing, beside) {
  const gable = (cfg.roof.ridge !== 'z') === (facing === 'east' || facing === 'west');
  const F2 = cfg.upper.floor, CH = cfg.ceilingHeight ?? cfg.height;
  const { eave, inside, ridge } = wallHeights(cfg, gable ? beside : facing), { low, wall } = grounds(cfg);
  return sheet([
    col([0, CH], [CH, F2], [F2, inside]), // floors to ceilings, and the floor between
    col([wall, 0], [0, F2], [F2, eave], [eave, ridge]), // floor to floor, wall and roof
    col([wall, eave]), // the outside wall
    col([low, wall], [wall, ridge]), // overall
  ], [[low, wall - low > 0.5 ? 'EXISTING GROUND' : 'GROUND'], ...(wall - low > 0.5 ? [[wall, 'NEW GROUND']] : []),
    [0, '1ST FLOOR'], [CH, 'CEILING'], [F2, '2ND FLOOR'], [inside, 'CEILING'], [eave, 'TOP OF WALL'], [ridge, 'ROOF PEAK']]);
}

// One floor on its own (level 1 or 2), and the crawl space.
export function floorHeights(cfg, level, facing, beside) {
  if (level === 'crawl' && cfg.slabWork) return sheet([col([cfg.slabWork.bottom, 0])], [[cfg.slabWork.bottom, 'BOTTOM OF TRENCH'], [0, '1ST FLOOR']]);
  if (level === 'crawl') return sheet([col([cfg.crawl.slab, 0])], [[cfg.crawl.slab, 'SLAB'], [0, '1ST FLOOR']]);
  const { cols, levels } = buildingHeights(cfg, facing, beside), F2 = cfg.upper?.floor ?? Infinity, CH = cfg.ceilingHeight ?? cfg.height, { wall } = grounds(cfg);
  if (level === 1) return sheet([col([wall, 0], [0, CH])], levels.filter(([y]) => y >= wall && y <= CH));
  const two = cols[1].filter(([a]) => a >= F2);
  return sheet([col(cols[0].at(-1)), col(...two), col([F2, two.at(-1)[1]])], levels.filter(([y]) => y >= F2));
}

// A single room: its ceiling, from the low side to the high side where it follows the roof.
export function roomHeights(cfg, upstairs, name) {
  const rooms = (upstairs ? cfg.upper.rooms : cfg.rooms) || [], own = rooms.find((r) => r.name === name);
  if (!own) return sheet([], []);
  const all = [own, ...(own.with || []).map((n) => rooms.find((r) => r.name === n)).filter(Boolean)];
  const box = { x0: Math.min(...all.map((r) => r.x0)), x1: Math.max(...all.map((r) => r.x1)), z0: Math.min(...all.map((r) => r.z0)), z1: Math.max(...all.map((r) => r.z1)) };
  if (!upstairs) {
    const CH = cfg.ceilingHeight ?? cfg.height;
    return sheet([col([0, CH])], [[0, 'FLOOR'], [CH, 'CEILING']]);
  }
  const U = cfg.upper, F2 = U.floor, R = cfg.roof, g = gableGeometry(R);
  const [a, b] = R.ridge === 'z' ? [box.x0, box.x1] : [box.z0, box.z1];
  const mid = (box.x0 + box.x1) / 2;
  if ((R.open || []).some((o) => mid < (o.to ?? Infinity) && mid > (o.from ?? -Infinity) && (o.side === 'north') === ((a + b) / 2 < g.vm))) {
    const rail = F2 + (U.guards?.at(-1)?.height ?? 42);
    return sheet([col([F2, rail])], [[F2, 'FLOOR'], [rail, 'RAILING']]);
  }
  // the ceiling is parallel to the roof, `drop` below it, and meets the eave walls' inside faces at U.height
  const drop = R.plate + R.pitch * 6.5 - F2 - U.height;
  const at = [a, b, ...(a < g.vm && b > g.vm ? [g.vm - 0.01, g.vm + 0.01] : [])].map((v) => g.h(Math.min(Math.max(v, g.v0 + 6.5), g.v1 - 6.5)) - drop);
  const lo = Math.min(...at), hi = Math.max(...at);
  const box2 = (U.fixtures || []).find((f) => f.kind === 'soffit' && f.x < box.x1 - 12 && f.x + f.width > box.x0 + 12 && f.z < box.z1 - 12 && f.z + f.depth > box.z0 + 12);
  const drops = box2 ? F2 + box2.bottom : null, slopes = hi - lo > 0.5;
  return sheet([...(box2 ? [col([F2, drops])] : []), col([F2, lo]), ...(slopes ? [col([F2, hi])] : [])],
    [[F2, 'FLOOR'], ...(box2 ? [[drops, 'DROPPED CEILING']] : []), [lo, slopes ? 'CEILING, LOW SIDE' : 'CEILING'], ...(slopes ? [[hi, 'CEILING, HIGH SIDE']] : [])]);
}

// The slope marks for a view square on to the gable ends: for each roof slope, a point on its
// surface [v (plan inches across the ridge), height], the rise per inch and the direction it
// climbs (+1 toward larger v), how far off the surface to draw it and how long. The main
// roof's two slopes, then (with `porches`) every sloped porch roof and canopy.
export function roofSlopes(cfg, porches = true) {
  const g = gableGeometry(cfg.roof);
  const out = g.slopes.map((s) => { const v = (s.wall + g.vm) / 2; return { v, y: s.h(v), rise: cfg.roof.pitch, up: -s.out, off: 15, run: 30 }; });
  const faces = cfg.roof.ridge === 'z' ? { west: -1, east: 1 } : { north: -1, south: 1 };
  if (porches) for (const f of (cfg.fixtures || []).filter((q) => q.kind === 'awning' && q.slope > 0 && faces[q.facing])) {
    const v = (cfg.roof.ridge === 'z' ? f.x : f.z) + f.depth / 2;
    out.push({ v, y: f.bottom + (f.thickness ?? 8) + (f.slope * f.depth) / 2, rise: f.slope, up: -faces[f.facing], off: 6, run: 24 });
  }
  return out;
}

// ---------- drawing ----------
// Sizes on the sheet, in inches of the building, so the drawing scales as one when zoomed:
// the first string stands `first` clear of the building and the strings are `gap` apart.
const SIZE = { first: 16, gap: 18, text: 8, tick: 3.2, name: 100 };
// (a single room's sheet is drawn at a bigger scale, so its lettering is smaller: k)
const sizes = (k = 1) => Object.fromEntries(Object.entries(SIZE).map(([n, v]) => [n, v * k]));
export const dimsWidth = ({ cols, k }, names = true, DIM = sizes(k)) => DIM.first + (cols.length - 1) * DIM.gap + (names ? DIM.name + 14 : 8);

const FONT = '"Arial Narrow", "Helvetica Neue", "Liberation Sans Narrow", Arial, sans-serif', PX = 64;
let ink = null;
// lines and lettering are drawn over everything else on the sheet
export const inks = (colors) => (ink ??= [1, 0.45].map((o) => new THREE.LineBasicMaterial({ color: colors.line, toneMapped: false, transparent: true, opacity: o, depthTest: false })));
// a line of text on a patch of the paper: a flat mesh `size` inches high
export function textMesh(text, size, { paper, line }, bold = false) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const font = `${bold ? 700 : 500} ${PX}px ${FONT}`;
  x.font = font;
  const w = Math.ceil(x.measureText(text).width) + 12, h = Math.round(PX * 1.12);
  c.width = w; c.height = h;
  x.fillStyle = paper; x.fillRect(0, 0, w, h);
  x.font = font; x.fillStyle = line; x.textBaseline = 'middle'; x.textAlign = 'center';
  x.fillText(text, w / 2, h / 2 + 3);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry((w / PX) * size, (h / PX) * size), new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: true, depthTest: false }));
  m.renderOrder = 1001;
  m.raycast = () => {};
  m.userData.width = (w / PX) * size;
  return m;
}

// Draw sets of strings on a plane square on to the view. `at(u, y, front)` places a point
// (u: left to right on the sheet), `turn` is the plane's turn about the vertical axis.
// `slopes` are roof slope marks, already placed on the sheet: { u, y, rise, up, off, run }.
export function drawDims(sets, { at, turn, colors, k = 1, slopes = [] }) {
  const DIM = sizes(k);
  const g = new THREE.Group(), strong = [], faint = [];
  g.name = 'elevation dimensions';
  g.renderOrder = 1000; // (over the pipes and wires, whose groups have orders of their own)
  const line = (to, u0, a, u1, b) => to.push(at(u0, a, 0), at(u1, b, 0));
  const text = (str, u, y, upright) => {
    const m = textMesh(str, DIM.text, colors);
    if (upright) m.geometry.rotateZ(Math.PI / 2); // reads from the right-hand side of the sheet
    m.geometry.rotateY(turn);
    m.position.copy(at(typeof u === 'function' ? u(m.userData.width) : u, typeof y === 'function' ? y(m.userData.width) : y, 1));
    g.add(m);
  };
  for (const { at: edge, lift = 0, cols, levels, names = true } of sets) {
    const uOf = (i) => edge + DIM.first + i * DIM.gap, end = uOf(cols.length - 1), T = DIM.tick;
    cols.forEach((list, i) => {
      const u = uOf(i);
      for (const [a, b] of list) {
        line(strong, u, a + lift, u, b + lift);
        for (const y of [a, b]) line(strong, u - T, y + lift - T, u + T, y + lift + T); // slash
        const mid = (a + b) / 2 + lift;
        // along its line, on the left of it; one too short for its figure has it past the end:
        // below for the ground, otherwise above
        text(fmtFt(b - a), u - 6.2 * k, (w) => (w + 4 * k < b - a ? mid : b <= 0.5 ? a + lift - 5 * k - w / 2 : b + lift + 5 * k + w / 2), true);
      }
    });
    // extension lines, from just clear of the building to the last string they serve, or out
    // to the level's name
    const ys = [...levels].sort((p, q) => p[0] - q[0]);
    for (const y of new Set([...cols.flat(2), ...(names ? ys.map((l) => l[0]) : [])])) {
      const far = cols.reduce((m, c, i) => (c.some((q) => q.includes(y)) ? i : m), 0);
      line(faint, edge + 4, y + lift, names && ys.some((l) => l[0] === y) ? end + 10 * k : uOf(far) + 5 * k, y + lift);
    }
    if (names) ys.forEach(([y, name], i) => {
      const u0 = end + 10 * k, u1 = u0 + DIM.name, r = 3.4 * k, up = !(ys[i + 1] && ys[i + 1][0] - y < 10.5 * k);
      line(strong, u0, y + lift, u1, y + lift);
      text(name, (w) => u0 + w / 2 + 1, y + lift + (up ? 5.4 : -5.4) * k, false);
      // level marker: a quartered circle
      for (let k = 0; k < 20; k++) { const p = (k / 20) * 2 * Math.PI, q = ((k + 1) / 20) * 2 * Math.PI; line(strong, u1 + r + r * Math.cos(p), y + lift + r * Math.sin(p), u1 + r + r * Math.cos(q), y + lift + r * Math.sin(q)); }
      line(strong, u1, y + lift, u1 + 2 * r, y + lift);
      line(strong, u1 + r, y + lift - r, u1 + r, y + lift + r);
    });
  }
  // a slope mark: a right triangle floating over the roof with its long side parallel to it,
  // 12 on the level leg and the rise on the upright one
  for (const { u, y, rise, up, off, run } of slopes) {
    const h = run * rise, y0 = y + off * Math.hypot(1, rise) - h / 2, a = u - (up * run) / 2, b = u + (up * run) / 2;
    line(strong, a, y0, b, y0 + h); line(strong, a, y0 + h, b, y0 + h); line(strong, a, y0, a, y0 + h);
    text('12', u, y0 + h + 5.6, false);
    text(String(+(rise * 12).toFixed(1)), (w) => a - up * (w / 2 + 2), y0 + h / 2, false);
  }
  [strong, faint].forEach((pts, i) => {
    const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), inks(colors)[i]);
    l.renderOrder = 1000;
    l.raycast = () => {};
    g.add(l);
  });
  return g;
}
export function disposeDims(g) {
  g.traverse((o) => { o.geometry?.dispose(); if (o.isMesh) { o.material.map?.dispose(); o.material.dispose(); } });
  g.removeFromParent();
}
