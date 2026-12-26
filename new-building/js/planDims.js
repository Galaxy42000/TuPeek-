import * as THREE from 'three';
import { textMesh, inks } from './elevationDims.js';
import { fmtFt } from './units.js';

// Dimensions for the blueprint plan sheets, drawn as on an architect's plan: on each side of
// the building a string along the openings, one along the inside walls that meet that side
// and the overall size, with slash ticks, extension lines and small figures along the lines.
// They are worked out from the walls of the floor shown, so they always fit the drawing.
// Sizes are in inches of the building: the lettering grows with the drawing when zoomed.
const SIZE = { first: 14, gap: 18, text: 6.5, tick: 2.8 };
const SIDES = ['north', 'south', 'west', 'east'];
const NAME = 4.6, ROOM_SIZE = 4, NOTE = 5;
const uniq = (list) => [...list].sort((a, b) => a - b).filter((v, i, s) => !i || v - s[i - 1] > 0.6);
const horizontal = (side) => side === 'north' || side === 'south';
// a wall runs east–west when it is longer that way
const span = (w) => (w.x1 - w.x0 >= w.z1 - w.z0 ? [w.x0, w.x1] : [w.z0, w.z1]);
const across = (w) => (w.x1 - w.x0 >= w.z1 - w.z0 ? [w.z0, w.z1] : [w.x0, w.x1]);
const eastWest = (w) => w.x1 - w.x0 >= w.z1 - w.z0;
// the edges of a wall's openings; ones with just a post between them (screen panels) count as one
const edgesOf = (w) => (w.openings || []).filter((o) => (o.bottom ?? 0) < 84).map((o) => [span(w)[0] + o.at, span(w)[0] + o.at + o.width]).sort((p, q) => p[0] - q[0])
  .reduce((list, e) => { const last = list.at(-1); if (last && e[0] - last[1] < 8) last[1] = Math.max(last[1], e[1]); else list.push(e); return list; }, []).flat();

// { box, sides: { north: [string, …], … } }: strings nearest the building first, each a list of positions
export function floorStrings(level) {
  const walls = level.walls || [], ext = walls.filter((w) => w.exterior);
  const box = { x0: Math.min(...ext.map((w) => w.x0)), x1: Math.max(...ext.map((w) => w.x1)), z0: Math.min(...ext.map((w) => w.z0)), z1: Math.max(...ext.map((w) => w.z1)) };
  const sides = {};
  for (const side of SIDES) {
    const h = horizontal(side), low = side === 'north' || side === 'west';
    const face = h ? (low ? box.z0 : box.z1) : low ? box.x0 : box.x1, ends = h ? [box.x0, box.x1] : [box.z0, box.z1];
    const outer = ext.filter((w) => eastWest(w) === h && Math.abs(across(w)[low ? 0 : 1] - face) < 1);
    const inner = low ? Math.max(...outer.map((w) => across(w)[1])) : Math.min(...outer.map((w) => across(w)[0]));
    // walls running away from this side, to their centres
    const meets = walls.filter((w) => !outer.includes(w) && eastWest(w) !== h && Math.abs(span(w)[low ? 0 : 1] - inner) < 3).map((w) => (across(w)[0] + across(w)[1]) / 2)
      .filter((v) => v > ends[0] + 12 && v < ends[1] - 12);
    sides[side] = [[...ends, ...outer.flatMap(edgesOf)], [...ends, ...meets], ends].map(uniq).filter((s, i) => i === 2 || s.length > 2);
  }
  return { box, sides };
}
// the crawl space: its posts and girders; or the pipes under a slab
export function crawlStrings(cfg) {
  if (cfg.slabWork) {
    const { box } = floorStrings(cfg), L = cfg.slabWork.lines;
    return { box, sides: { north: [[box.x0, box.x1]], south: [uniq([box.x0, box.x1, ...L.x])], west: [uniq([box.z0, box.z1, ...L.z]), [box.z0, box.z1]], east: [] } };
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
// one room (and any it opens to): its openings and inside size
export function roomStrings(level, name) {
  const own = (level.rooms || []).find((r) => r.name === name);
  if (!own) return null;
  const all = [own, ...(own.with || []).map((n) => level.rooms.find((r) => r.name === n)).filter(Boolean)];
  const box = { x0: Math.min(...all.map((r) => r.x0)), x1: Math.max(...all.map((r) => r.x1)), z0: Math.min(...all.map((r) => r.z0)), z1: Math.max(...all.map((r) => r.z1)) }, sides = {};
  for (const side of SIDES) {
    const h = horizontal(side), low = side === 'north' || side === 'west', ends = h ? [box.x0, box.x1] : [box.z0, box.z1];
    const face = h ? (low ? box.z0 : box.z1) : low ? box.x0 : box.x1;
    const on = (level.walls || []).filter((w) => eastWest(w) === h && Math.abs(across(w)[low ? 1 : 0] - face) < 1).flatMap(edgesOf).filter((v) => v > ends[0] - 0.6 && v < ends[1] + 0.6);
    sides[side] = [...(on.length ? [uniq([...ends, ...on])] : []), ...(low || on.length ? [ends] : [])];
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
  for (const { box, sides, clear = {}, dx = 0, note } of sets) {
    for (const side of SIDES) {
      const h = horizontal(side), out = side === 'north' || side === 'west' ? -1 : 1;
      const face = { north: box.z0, south: box.z1, west: box.x0, east: box.x1 }[side], from = face + out * (clear[side] || 0);
      const L = (to, u0, v0, u1, v1) => (h ? line(to, u0 + dx, v0, u1 + dx, v1) : line(to, v0 + dx, u0, v1 + dx, u1)); // u along the side, v away from it
      const strings = sides[side] || [], reach = new Map();
      strings.forEach((pts, i) => {
        const v = from + out * (D.first + i * D.gap), T = D.tick;
        for (const p of pts) reach.set(p, v + out * 3.5 * k);
        L(strong, pts[0] - 2 * T, v, pts.at(-1) + 2 * T, v);
        for (const p of pts) L(strong, p - T, h ? v + T : v - T, p + T, h ? v - T : v + T); // slash
        // figures over the line (on its left when upright); one too long for its space goes on
        // the other side, clear of its neighbours
        const used = { over: [], under: [] }, free = (row, a, b) => used[row].every(([p, q]) => b < p || a > q);
        const segs = pts.slice(1).map((b, j) => [pts[j], b]).sort((p, q) => q[1] - q[0] - (p[1] - p[0]));
        for (const [a, b] of segs) text(fmtFt(b - a), D.text, (w) => {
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
      for (const [p, v] of reach) L(faint, p, face + out * 4 * k, p, v);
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
  return { x, z, lines: parts.map((t, i) => [i ? t : t.toUpperCase(), i ? ROOM_SIZE : NAME, !i]) };
}
