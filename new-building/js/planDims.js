import * as THREE from 'three';
import { textMesh, inks } from './elevationDims.js';
import { fmtFt, fmtIn } from './units.js';

// Dimensions for the blueprint plan sheets, drawn as on an architect's plan: on each side of
// the building a string along the openings, one along the inside walls that meet that side
// and the overall size, with slash ticks, extension lines and small figures along the lines.
// They are worked out from the walls of the floor shown, so they always fit the drawing.
// Sizes are in inches of the building: the lettering grows with the drawing when zoomed.
const SIZE = { first: 14, gap: 18, text: 6.5, tick: 2.8 };
const SIDES = ['north', 'south', 'west', 'east'];
const NAME = 4.6, ROOM_SIZE = 4, NOTE = 5;
const uniq = (list) => [...list].sort((a, b) => a - b).filter((v, i, s) => !i || v - s[i - 1] > 0.6);
const fig = (v) => (v < 11.95 ? fmtIn(v) : fmtFt(v)); // (thicknesses in plain inches)
const lining = (level, w) => (w.exterior && level.insideFoam ? level.insideFoam.depth + level.insideFoam.strap + level.insideFoam.board : 0);
const horizontal = (side) => side === 'north' || side === 'south';
// a wall runs east–west when it is longer that way
const span = (w) => (w.x1 - w.x0 >= w.z1 - w.z0 ? [w.x0, w.x1] : [w.z0, w.z1]);
const across = (w) => (w.x1 - w.x0 >= w.z1 - w.z0 ? [w.z0, w.z1] : [w.x0, w.x1]);
const eastWest = (w) => w.x1 - w.x0 >= w.z1 - w.z0;
// the edges of a wall's openings; ones with just a post between them (screen panels) count as one
const edgesOf = (w) => (w.openings || []).filter((o) => (o.bottom ?? 0) < 84).map((o) => [span(w)[0] + o.at, span(w)[0] + o.at + o.width]).sort((p, q) => p[0] - q[0])
  .reduce((list, e) => { const last = list.at(-1); if (last && e[0] - last[1] < 8) last[1] = Math.max(last[1], e[1]); else list.push(e); return list; }, []).flat();

// { box, sides: { north: [string, …], … }, thick }: strings nearest the building first, each a
// list of positions: the openings; the faces of every wall that meets that side, with the
// layers inside and outside the outside walls; the centres of the inside walls; the overall
// size. thick: walls that meet no side, whose thickness is marked on the wall itself
export function floorStrings(level) {
  const walls = level.walls || [], ext = walls.filter((w) => w.exterior);
  const box = { x0: Math.min(...ext.map((w) => w.x0)), x1: Math.max(...ext.map((w) => w.x1)), z0: Math.min(...ext.map((w) => w.z0)), z1: Math.max(...ext.map((w) => w.z1)) };
  const sides = {}, marked = new Set(), out = level.palette?.exteriorFoam?.out ?? 0;
  for (const side of SIDES) {
    const h = horizontal(side), low = side === 'north' || side === 'west';
    const face = h ? (low ? box.z0 : box.z1) : low ? box.x0 : box.x1, ends = h ? [box.x0, box.x1] : [box.z0, box.z1];
    const outer = ext.filter((w) => eastWest(w) === h && Math.abs(across(w)[low ? 0 : 1] - face) < 1);
    const inner = low ? Math.max(...outer.map((w) => across(w)[1])) : Math.min(...outer.map((w) => across(w)[0]));
    // walls running away from this side, to their centres
    const met = walls.filter((w) => !outer.includes(w) && eastWest(w) !== h && Math.abs(span(w)[low ? 0 : 1] - inner) < 3);
    met.forEach((w) => marked.add(w));
    outer.forEach((w) => marked.add(w));
    // the outside walls at this side's two ends, which run past it rather than up to it
    const corner = ext.filter((w) => eastWest(w) !== h && !met.includes(w) && (Math.abs(across(w)[0] - ends[0]) < 1 || Math.abs(across(w)[1] - ends[1]) < 1) && (low ? span(w)[0] < inner + 3 && span(w)[1] > inner + 1 : span(w)[1] > inner - 3 && span(w)[0] < inner - 1));
    const faces = [...met, ...corner].flatMap((w) => { const [a, b] = across(w), li = lining(level, w); return [a, b, ...(li ? [a - ends[0] < 1 ? b + li : a - li] : [])]; });
    const meets = met.map((w) => (across(w)[0] + across(w)[1]) / 2)
      .filter((v) => v > ends[0] + 12 && v < ends[1] - 12);
    sides[side] = [[...ends, ...outer.flatMap(edgesOf)], [...ends, ...faces, ...(out ? [ends[0] - out, ends[1] + out] : [])], [...ends, ...meets], ends].map(uniq).filter((s, i) => i === 3 || s.length > 2);
  }
  return { box, sides, thick: walls.filter((w) => !marked.has(w)).map((w) => ({ ew: eastWest(w), faces: across(w), at: span(w)[0] + 13 })) };
}
// The porch and the awnings outside the first floor, added to its strings: along the front of
// a porch its posts (to their centres) and its whole length; out from the wall, beside it, the
// posts' outside face, the paved floor and the edge of the roof over it. covers: the roofs' outlines, dashed.
export function withPorch(strings, cfg) {
  const sides = { ...strings.sides }, covers = [], beside = [], { box } = strings;
  for (const f of (cfg.fixtures || []).filter((q) => q.kind === 'awning' && ['north', 'south'].includes(q.facing))) {
    const x0 = f.x, x1 = f.x + f.width, south = f.facing === 'south', wall = south ? f.z : f.z + f.depth, edge = south ? f.z + f.depth : f.z, k = south ? 1 : -1;
    const size = `${fmtFt(f.width)} × ${fmtFt(f.depth)}`;
    if (!f.posts) { covers.push({ x0, x1, z0: f.z, z1: f.z + f.depth, at: [(x0 + x1) / 2, (wall + edge) / 2], lines: [['AWNING ABOVE', 5, true], [size, 4, false]] }); continue; }
    const ps = f.postSize ?? 6, n = Math.max(2, Math.round(f.width / (f.postSpacing ?? 108)) + 1), front = edge - k * (f.postInset ?? 2);
    const floor = (cfg.stoneSteps || []).find((s) => s.box && s.box[0] < x1 && s.box[2] > x0 && Math.abs((south ? s.box[1] : s.box[3]) - wall) < 8 && s.box[2] - s.box[0] > f.width / 2);
    const paved = floor && Math.abs(floor.box[south ? 3 : 1] - edge) > 1 ? floor.box[south ? 3 : 1] : null; // (null: it ends at the roof's edge)
    covers.push({ x0, x1, z0: f.z, z1: f.z + f.depth, at: [(x0 + x1) / 2, Math.abs(edge - front) > 14 ? (edge + (paved ?? front)) / 2 : edge - k * 9], lines: [['EDGE OF PORCH ROOF ABOVE', 5, true]] });
    const posts = Array.from({ length: n }, (_, i) => x0 + ps / 2 + 1 + ((f.width - ps - 2) * i) / (n - 1));
    const along = [[x0, ...posts, x1], uniq([box.x0, x0, x1, box.x1])].map((s) => Object.assign(s, { from: Math.abs(edge - (south ? box.z1 : box.z0)) }));
    sides[f.facing] = [...along, ...sides[f.facing]];
    beside.push(...[[wall, front, edge], ...(paved != null ? [[wall, paved, edge]] : []), [wall, edge]].map((s) => Object.assign(uniq(s), { from: x1 - box.x1 })));
  }
  return { ...strings, sides, covers, beside };
}
// the crawl space: its posts and girders; or the pipes under a slab
export function crawlStrings(cfg) {
  if (cfg.slabWork) {
    const { box } = floorStrings(cfg), L = cfg.slabWork.lines;
    return { box,
      // the drains run out the south side, so their string goes on the north
      sides: { north: [uniq([box.x0, box.x1, ...L.x]), [box.x0, box.x1]], south: [], west: [uniq([box.z0, box.z1, ...L.z]), [box.z0, box.z1]], east: [] } };
  }
  const { box } = floorStrings(cfg), x = uniq([box.x0, box.x1, ...cfg.crawl.posts.xs]), z = uniq([box.z0, box.z1, ...cfg.crawl.girders]);
  const X = [box.x0, box.x1], Z = [box.z0, box.z1];
  return { box, sides: { north: [X], south: [x], west: [z, Z], east: [] } };
}
// the roof: skylights, then the walls and the overhangs past them, then the whole roof
export function roofStrings(cfg) {
  const R = cfg.roof, O = R.overhang ?? 12, K = R.rake ?? O, ew = R.ridge !== 'z', { box } = floorStrings(cfg);
  const x = ew ? [R.x0 - K, R.x1 + K] : [R.x0 - O, R.x1 + O], z = ew ? [R.z0 - (R.overhangNorth ?? O), R.z1 + (R.overhangSouth ?? O)] : [R.z0 - K, R.z1 + K];
  const sky = cfg.upper?.skylights || [], mid = R.split ? [] : [ew ? (R.z0 + R.z1) / 2 : (R.x0 + R.x1) / 2];
  const pick = (a, b, ends) => (sky.length ? [uniq([...ends, ...sky.flatMap((s) => [s[a], s[b]])])] : []);
  return { box: { x0: x[0], x1: x[1], z0: z[0], z1: z[1] }, sides: {
    north: [...pick(0, 2, x), uniq([...x, box.x0, box.x1, ...(ew ? [] : mid)]), x], south: [],
    west: [...pick(1, 3, z), uniq([...z, box.z0, box.z1, ...(ew ? mid : [])]), z], east: [] } };
}
// one room (and any it opens to): its openings, inside size and the thickness of the walls round it
export function roomStrings(level, name) {
  const own = (level.rooms || []).find((r) => r.name === name);
  if (!own) return null;
  const all = [own, ...(own.with || []).map((n) => level.rooms.find((r) => r.name === n)).filter(Boolean)];
  const box = { x0: Math.min(...all.map((r) => r.x0)), x1: Math.max(...all.map((r) => r.x1)), z0: Math.min(...all.map((r) => r.z0)), z1: Math.max(...all.map((r) => r.z1)) }, sides = {};
  for (const side of SIDES) {
    const h = horizontal(side), low = side === 'north' || side === 'west', ends = h ? [box.x0, box.x1] : [box.z0, box.z1];
    const face = h ? (low ? box.z0 : box.z1) : low ? box.x0 : box.x1;
    const on = (level.walls || []).filter((w) => eastWest(w) === h && Math.abs(across(w)[low ? 1 : 0] - face) < 1).flatMap(edgesOf).filter((v) => v > ends[0] - 0.6 && v < ends[1] + 0.6);
    // the walls at the two ends of this side, layer by layer
    const past = [0, 1].flatMap((i) => {
      const far = h ? [box.z0, box.z1] : [box.x0, box.x1];
      const w = (level.walls || []).filter((q) => eastWest(q) !== h && Math.abs(across(q)[1 - i] + (i ? -1 : 1) * lining(level, q) - ends[i]) < 0.6 && Math.min(span(q)[1], far[1]) - Math.max(span(q)[0], far[0]) > 1)[0];
      return w ? across(w) : [];
    });
    sides[side] = [...(on.length ? [uniq([...ends, ...on])] : []), ...(low || on.length ? [uniq([...ends, ...past])] : [])];
  }
  return { box, sides };
}

// Draw them. Each set: { box, sides, clear: { north… } (what sticks out past the walls), dx, note }.
// `words` are { x, z, lines: [[text, size, bold]] } for room names and the stair. Returns the group and
// the ground it covers, everything in inches at height y.
export function drawPlan(sets, words, { colors, y, k = 1 }) {
  const g = new THREE.Group(), strong = [], faint = [];
  g.name = 'plan dimensions';
  g.renderOrder = 1000; // (over the pipes and wires, whose groups have orders of their own)
  const D = Object.fromEntries(Object.entries(SIZE).map(([n, v]) => [n, v * k]));
  const area = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
  const cover = (x, z) => { area.x0 = Math.min(area.x0, x); area.x1 = Math.max(area.x1, x); area.z0 = Math.min(area.z0, z); area.z1 = Math.max(area.z1, z); };
  const line = (to, x0, z0, x1, z1) => to.push(new THREE.Vector3(x0, y, z0), new THREE.Vector3(x1, y, z1));
  const text = (str, size, place, upright, bold) => {
    const m = textMesh(str, size, colors, bold);
    const [x, z] = place(m.userData.width);
    if (upright) m.geometry.rotateZ(Math.PI / 2); // reads from the right-hand side of the sheet
    m.geometry.rotateX(-Math.PI / 2);
    m.position.set(x, y, z);
    g.add(m);
    return m.userData.width;
  };
  for (const { box, sides, clear = {}, dx = 0, note, thick = [], covers = [], beside = [] } of sets) {
    for (const c of covers) {
      const P = [[c.x0, c.z0], [c.x1, c.z0], [c.x1, c.z1], [c.x0, c.z1]];
      P.forEach(([a, b], i) => {
        const [q, r] = P[(i + 1) % 4], N = Math.max(1, Math.round(Math.hypot(q - a, r - b) / 9)), at = (t) => [a + dx + (q - a) * t, b + (r - b) * t];
        for (let j = 0; j < N; j++) line(strong, ...at(j / N), ...at((j + 0.62) / N));
      });
      c.lines.forEach(([str, size, bold], i) => text(str, size, () => [c.at[0] + dx, c.at[1] + (i - (c.lines.length - 1) / 2) * 6.5], false, bold));
    }
    for (const { ew, faces: [a, b], at } of thick) {
      const T = D.tick, l = (u0, v0, u1, v1) => (ew ? line(strong, v0 + dx, u0, v1 + dx, u1) : line(strong, u0 + dx, v0, u1 + dx, v1)); // u across the wall, v along it
      l(a - 3 * k, at, b + 9 * k, at);
      for (const p of [a, b]) l(p - T, at + T, p + T, at - T);
      text(fig(b - a), D.text * 0.8, (w) => (ew ? [at + dx, b + 10 * k + w / 2] : [b + 10 * k + w / 2 + dx, at]), ew);
    }
    for (const [side, list] of [...SIDES.map((s) => [s, sides[s] || []]), ['east', beside]]) {
      const h = horizontal(side), out = side === 'north' || side === 'west' ? -1 : 1;
      const face = { north: box.z0, south: box.z1, west: box.x0, east: box.x1 }[side], from = face + out * (clear[side] || 0);
      const L = (to, u0, v0, u1, v1) => (h ? line(to, u0 + dx, v0, u1 + dx, v1) : line(to, v0 + dx, u0, v1 + dx, u1)); // u along the side, v away from it
      const reach = new Map(); // (each position: how far out its extension line goes, and from where)
      list.forEach((pts, i) => {
        const v = from + out * (D.first + i * D.gap), T = D.tick;
        for (const p of pts) reach.set(p, [v + out * 3.5 * k, Math.min(pts.from ?? 0, reach.get(p)?.[1] ?? Infinity)]);
        L(strong, pts[0] - 2 * T, v, pts.at(-1) + 2 * T, v);
        for (const p of pts) L(strong, p - T, h ? v + T : v - T, p + T, h ? v - T : v + T); // slash
        // figures over the line (on its left when upright); one too long for its space goes on
        // the other side, clear of its neighbours
        const used = { over: [], under: [] }, free = (row, a, b) => used[row].every(([p, q]) => b < p || a > q);
        const segs = pts.slice(1).map((b, j) => [pts[j], b]).sort((p, q) => q[1] - q[0] - (p[1] - p[0]));
        for (const [a, b] of segs) text(fig(b - a), D.text, (w) => {
          const c = (a + b) / 2, half = w / 2;
          const tries = [['over', c], ...(w > b - a - 1.5 * k ? [['under', c]] : []), ...[1, -1, 1.6, -1.6, 2.2, -2.2].flatMap((n) => [['under', c + n * half], ['over', c + n * half]])];
          const fits = w <= b - a - 1.5 * k;
          const [row, at] = tries.find(([r, m], n) => (n > 0 || fits) && free(r, m - half, m + half)) || ['under', c];
          used[row].push([at - half, at + half]);
          const off = v + (row === 'over' ? -1 : 1) * (D.text * 0.56 + 1.3 * k);
          return h ? [at + dx, off] : [off + dx, at];
        }, !h);
        const e = v + out * D.gap * 0.7;
        if (h) { cover(pts[0] + dx - 8 * k, e); cover(pts.at(-1) + dx + 8 * k, e); } else { cover(e + dx, pts[0] - 8 * k); cover(e + dx, pts.at(-1) + 8 * k); }
      });
      for (const [p, [v, start]] of reach) L(faint, p, face + out * (start + 4 * k), p, v);
    }
    cover(box.x0 + dx, box.z0); cover(box.x1 + dx, box.z1);
    if (note) {
      const z = area.z1 + NOTE;
      text(note, NOTE * k, (w) => [box.x0 + dx + w / 2, z], false);
      cover(box.x0 + dx, z + NOTE);
    }
  }
  for (const { x, z, lines } of words) {
    let at = z - lines.slice(1).reduce((s, l) => s + l[1] * 1.25, 0) / 2;
    lines.forEach(([str, size, bold], i) => { if (i) at += (lines[i - 1][1] + size) * 0.62; text(str, size, () => [x, at], false, bold); });
  }
  [strong, faint].forEach((pts, i) => {
    if (!pts.length) return;
    const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), inks(colors)[i]);
    l.renderOrder = 1000;
    l.raycast = () => {};
    g.add(l);
  });
  return { group: g, area };
}
// a room's label or a stair's arrow, from the labels of the 3D view: { x, z, lines }
export function planWords(el, x, z) {
  const parts = [...el.childNodes].map((n) => n.textContent.trim()).filter(Boolean);
  if (el.classList.contains('stair')) return { x, z, lines: [[parts.join(' '), NAME, true]] };
  if (el.classList.contains('crawl')) return { x, z, lines: [[parts.join(' '), NAME, false]] };
  return { x, z, lines: roomLines(...parts) };
}
// a room's name with its size under it
export const roomLines = (...parts) => parts.map((t, i) => [i ? t : t.toUpperCase(), i ? ROOM_SIZE : NAME, !i]);
