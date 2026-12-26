import { Pen, TXT, fmtFt } from './drawingPen.js';
import SITE from '../rooms/siteMap.js';

// The Site design sheet: the property on the county's map, with its streams, ponds and ground
// contours, and the part around the house enlarged. Laid out in feet, drawn in sheet inches.
const PLAN = 0.29, NEAR = 1.1; // sheet inches per foot
const pairs = (f) => Array.from({ length: f.length / 2 }, (_, i) => [f[2 * i], f[2 * i + 1]]);
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const feet = (v) => `${Math.round(v)}′`;
const box = (x, y, w, d, turn) => { const a = (turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (i * w * c - j * d * s) / 2, y + (i * w * s + j * d * c) / 2]); };
const areaOf = (P) => Math.abs(P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const inside = (P, [x, y]) => P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0] ? !t : t; }, false);
const onto = (q, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], L = d[0] ** 2 + d[1] ** 2, t = L ? Math.min(1, Math.max(0, ((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1]) / L)) : 0; return [a[0] + d[0] * t, a[1] + d[1] * t]; };

// what of a line, or a shape, lies in a window
function clipSeg(a, b, w) {
  let s = 0, t = 1; const d = [b[0] - a[0], b[1] - a[1]];
  for (const [p, q] of [[-d[0], a[0] - w.x0], [d[0], w.x1 - a[0]], [-d[1], a[1] - w.y0], [d[1], w.y1 - a[1]]]) {
    if (!p) { if (q < 0) return null; continue; }
    const r = q / p;
    if (p < 0) s = Math.max(s, r); else t = Math.min(t, r);
  }
  return s < t ? [[a[0] + d[0] * s, a[1] + d[1] * s], [a[0] + d[0] * t, a[1] + d[1] * t]] : null;
}
function clipShape(P, w) {
  for (const [k, v, up] of [[0, w.x0, 1], [0, w.x1, -1], [1, w.y0, 1], [1, w.y1, -1]]) {
    const out = [], ok = (p) => (p[k] - v) * up >= 0;
    P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (ok(p)) out.push(p); if (ok(p) !== ok(q)) { const t = (v - p[k]) / (q[k] - p[k]); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
    P = out;
  }
  return P;
}
// the roomiest spot in a shape, for its name
function middle(P, clear = []) {
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), lo = [Math.min(...xs), Math.min(...ys)], hi = [Math.max(...xs), Math.max(...ys)];
  let best = { r: 0 };
  for (let i = 1; i < 30; i++) for (let j = 1; j < 30; j++) {
    const q = [lo[0] + ((hi[0] - lo[0]) * i) / 30, lo[1] + ((hi[1] - lo[1]) * j) / 30];
    if (!inside(P, q)) continue;
    const r = Math.min(...P.map((p, n) => dist(q, onto(q, p, P[(n + 1) % P.length]))), ...clear.map((c) => dist(q, c) - 45));
    if (r > best.r) best = { r, q };
  }
  return best;
}

const LOTS = SITE.lots.map(([block, lot, acres, f]) => ({ block, lot, acres, P: pairs(f), mine: SITE.subject.some(([b, l]) => b === block && l === lot) }));
const MINE = LOTS.filter((l) => l.mine);
const STREAMS = SITE.streams.map(pairs), HIDDEN = SITE.hidden.map(pairs), PONDS = SITE.ponds.map(pairs), CONTOURS = SITE.contours.map(([c, f]) => [c, pairs(f)]);
const near = (a, b) => dist(a, b) < 1;
const sides = (P) => P.map((p, i) => [p, P[(i + 1) % P.length]]);
// the line between the two lots is inside the property; the rest is its edge
const SHARED = sides(MINE[0].P).filter(([a, b]) => MINE[1].P.some((q) => near(q, a)) && MINE[1].P.some((q) => near(q, b)));
const EDGE = MINE.flatMap((l) => sides(l.P)).filter(([a, b]) => !SHARED.some(([p, q]) => (near(a, p) && near(b, q)) || (near(a, q) && near(b, p))));
const HOUSE = box(SITE.house.x, SITE.house.y, SITE.house.w, SITE.house.d, SITE.house.turn);

function draw(p, w, s, ox, oy, close) {
  p.view(s, ox - w.x0 * s, oy - w.y0 * s);
  const at = (q) => p.p(q), segs = (pts, put) => { for (let i = 1; i < pts.length; i++) { const c = clipSeg(pts[i - 1], pts[i], w); if (c) put(...c); } };
  const flat = (P, color) => { const c = clipShape(P, w); if (c.length > 2) p.tints.push({ pts: c.map(at), color }); };
  for (const l of MINE) flat(l.P, 'land');
  for (const P of PONDS) flat(P, 'pond');
  // contours, each with its elevation along it
  const said = [];
  for (const [c, line] of CONTOURS) {
    segs(line, (a, b) => p.raw('contour', at(a), at(b)));
    const home = (q) => MINE.some((l) => inside(l.P, q)), ok = line.filter((q) => q[0] > w.x0 + 14 / s && q[0] < w.x1 - 14 / s && q[1] > w.y0 + 8 / s && q[1] < w.y1 - 8 / s);
    const spots = [...ok.filter(home).slice(Math.floor(ok.filter(home).length / 2)), ...ok];
    if (ok.length < 6) continue;
    for (const q of spots) {
      const [x, y] = at(q), wide = close ? 130 : 150;
      if (said.some((t) => Math.hypot(t[0] - x, t[1] - y) < (t[2] === c ? wide : 26))) continue;
      if (close && [...HOUSE, ...SITE.checks.flatMap((k) => [0.35, 0.5, 0.65].map((t) => [k.from[0] + (k.to[0] - k.from[0]) * t, k.from[1] + (k.to[1] - k.from[1]) * t]))].some((h) => dist(h, q) * s < 26)) continue;
      said.push([x, y, c]);
      p.text(`${c}`, [x, y], close ? 5 : 4.4, { color: 'contour' });
    }
  }
  // the neighbors, lightly
  for (const l of LOTS) if (!l.mine) for (const [a, b] of sides(l.P)) segs([a, b], (q, r) => p.line('beyond', q, r));
  for (const b of SITE.neighborBuildings) { const B = box(...b); segs([...B, B[0]], (q, r) => p.line('beyond', q, r)); }
  // streams: full strength on and beside the property
  const mine = (q) => MINE.some((l) => inside(l.P, q) || sides(l.P).some(([a, b]) => dist(q, onto(q, a, b)) < 12));
  const water = (a, b, dash) => {
    const on = mine([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), [u, v] = [at(a), at(b)];
    if (!dash) { p.water.push([u, v, on ? 1.5 : 0.7, on]); p.snap(u, v); return; }
    const L = dist(u, v), n = (t) => [u[0] + ((v[0] - u[0]) * t) / L, u[1] + ((v[1] - u[1]) * t) / L];
    for (let t = 0; t < L; t += 4) p.water.push([n(t), n(Math.min(L, t + 2.2)), on ? 1.2 : 0.6, on]);
  };
  for (const line of STREAMS) segs(line, (a, b) => water(a, b));
  for (const line of HIDDEN) segs(line, (a, b) => water(a, b, true));
  // the drive
  const d = pairs(SITE.drive.line), half = SITE.drive.width / 2;
  const normal = (i) => { const a = d[Math.max(0, i - 1)], b = d[Math.min(d.length - 1, i + 1)], L = dist(a, b); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
  for (const k of [-half, half]) segs(d.map((q, i) => { const n = normal(i); return [q[0] + n[0] * k, q[1] + n[1] * k]; }), (a, b) => p.raw(close ? 'thin' : 'beyond', at(a), at(b)));
  // the property's edge and buildings
  for (const [a, b] of SHARED) segs([a, b], (q, r) => { p.dashed('thin', q, r, 7, 3); p.snap(at(q), at(r)); });
  for (const [a, b] of EDGE) segs([a, b], (q, r) => p.metal([q, r], close ? 2 : 1.8));
  for (const f of SITE.outbuildings) p.cut(pairs(f), null, close ? 0.7 : 0.4);
  p.cut(HOUSE, null, close ? 1.4 : 0.8);
  p.hatch(HOUSE, 45, close ? 4 : 1.6, 'thin');
  const F = [[w.x0, w.y0], [w.x1, w.y0], [w.x1, w.y1], [w.x0, w.y1]].map(at);
  F.forEach((q, i) => p.raw('thin', q, F[(i + 1) % 4]));
  p.cells.push({ x0: F[0][0], x1: F[2][0], y0: F[0][1], y1: F[2][1], s: s / 12, feet: true });
}

// a dimension between two points, its figure in the middle of the line
function span(p, a, b, str, { t = 0.5, size = TXT.dim, bold = false } = {}) {
  const [u, v] = [p.p(a), p.p(b)], L = dist(u, v), d = [(v[0] - u[0]) / L, (v[1] - u[1]) / L];
  p.raw('thin', u, v);
  for (const q of [u, v]) p.raw('thin', [q[0] - d[0] * 0.1 - (d[0] - d[1]) * 2.4, q[1] - (d[1] + d[0]) * 2.4], [q[0] + (d[0] - d[1]) * 2.4, q[1] + (d[1] + d[0]) * 2.4]);
  let turn = Math.atan2(d[1], d[0]);
  if (turn > Math.PI / 2 || turn < -Math.PI / 2) turn += Math.PI;
  p.text(str, [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t], size, { turn, bold });
}
// a figure lying along a line, `out` sheet inches to its left
function along(p, a, b, str, out, size = TXT.dim) {
  const [u, v] = [p.p(a), p.p(b)], L = dist(u, v), n = [-(v[1] - u[1]) / L, (v[0] - u[0]) / L];
  let turn = Math.atan2(v[1] - u[1], v[0] - u[0]);
  if (turn > Math.PI / 2) turn -= Math.PI; else if (turn < -Math.PI / 2) turn += Math.PI;
  p.text(str, [(u[0] + v[0]) / 2 + n[0] * out, (u[1] + v[1]) / 2 + n[1] * out], size, { turn });
}
// the shortest way from the house to a set of lines
function toHouse(lines) {
  let best = { L: Infinity };
  const put = (a, b) => { const L = dist(a, b); if (L < best.L) best = { L, a, b }; };
  for (const [a, b] of lines) { for (const h of HOUSE) put(h, onto(h, a, b)); for (const [g, h] of sides(HOUSE)) for (const q of [a, b]) put(onto(q, g, h), q); }
  return best;
}
function scaleBar(p, [x, y], s, step, n) {
  for (let i = 0; i < n; i++) {
    const a = [x + i * step * s, y], b = [x + (i + 1) * step * s, y + 4];
    for (const [q, r] of [[a, [b[0], a[1]]], [[b[0], a[1]], b], [b, [a[0], b[1]]], [[a[0], b[1]], a]]) p.raw('thin', q, r);
    if (i % 2 === 0) p.heavy.push([[a[0], y + 2], [b[0], y + 2], 4]);
  }
  for (let i = 0; i <= n; i++) p.text(i === n ? `${i * step} ft` : `${i * step}`, [x + i * step * s, y - 6], TXT.note);
}

export function drawSite(colors, z) {
  const p = new Pen(), w = SITE.frame, m = SITE.near, H = (w.y1 - w.y0) * PLAN, W = (w.x1 - w.x0) * PLAN, X = W + 46, nh = (m.y1 - m.y0) * NEAR, ny = H - nh;
  // ---------- the whole property ----------
  draw(p, w, PLAN, 0, 0, false);
  const pad = 8 / PLAN;
  for (const l of LOTS) {
    if (l.mine) continue;
    const shape = clipShape(l.P, { x0: w.x0 + pad, y0: w.y0 + pad, x1: w.x1 - pad, y1: w.y1 - pad });
    if (shape.length < 3) continue;
    const { q, r } = middle(shape, SITE.neighborBuildings), R = r * PLAN;
    if (R < 5 || areaOf(shape) < 0.25 * areaOf(l.P) && R < 16) continue;
    const small = R < 17, name = small ? l.lot : `G4 ${l.block} ${l.lot}`;
    p.say(R < 9 ? [name] : [name, `${l.acres} ac`], [q[0], q[1] + (R < 9 ? 0 : 3 / PLAN)], small ? 4 : 5, { color: 'faint' });
  }
  const [a59, a75] = ['59', '75'].map((k) => MINE.find((l) => l.lot === k));
  p.say(['G4 1 59', `${a59.acres} ac`], [735, 1640], 9, { bold: true });
  p.note(['G4 1 75', `${a75.acres} ac`], [1100, 915], [-70, -40], 6);
  for (const r of SITE.roads) p.text(r.name, p.p([r.x, r.y]), 5.5, { turn: (r.turn * Math.PI) / 180 });
  // the length of each side; ones in line with each other as one
  const runs = [];
  for (const [a, b] of EDGE) {
    const way = (q, r) => Math.atan2(r[1] - q[1], r[0] - q[0]), last = runs.at(-1);
    if (last && near(last[1], a) && Math.abs(Math.sin(way(...last) - way(a, b))) < 0.02) last[1] = b; else runs.push([a, b]);
  }
  for (const [a, b] of runs) {
    const L = dist(a, b), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], outward = MINE.some((l) => inside(l.P, [mid[0] + n[0] * 5, mid[1] + n[1] * 5])) ? -1 : 1;
    if (L * PLAN > 40) along(p, a, b, feet(L), outward * 7.5);
  }
  p.note('HOUSE', HOUSE[1], [62, 26], 6);
  p.title('SITE PLAN', `Lots 59 and 75 together: ${(a59.acres + a75.acres).toFixed(2)} ac by the county's figures`, [0, -20]);
  scaleBar(p, [W - 600 * PLAN - 14, -22], PLAN, 100, 6);
  // north: the grid's is straight up, true north a little west of it
  { const o = [W - 26, H - 62], t = (SITE.trueNorth * Math.PI) / 180, d = [-Math.sin(t), Math.cos(t)], n = [d[1], -d[0]], q = (u, v) => [o[0] + d[0] * u + n[0] * v, o[1] + d[1] * u + n[1] * v];
    p.fills.push([[o[0] - 13, o[1] - 6], [o[0] + 13, o[1] - 6], [o[0] + 13, o[1] + 52], [o[0] - 13, o[1] + 52]]);
    p.heavy.push([q(0, 0), q(36, 0), 0.9], [q(36, 0), q(24, 5), 0.9], [q(36, 0), q(24, -5), 0.9]); p.text('N', q(44, 0), 9, { bold: true }); }

  // ---------- around the house, enlarged ----------
  draw(p, m, NEAR, X, ny, true);
  for (const c of SITE.checks) span(p, c.from, c.to, feet(dist(c.from, c.to)), { size: 8, bold: true, t: c.wrote === 250 ? 0.18 : 0.42 });
  const all = [...STREAMS, ...HIDDEN].flatMap((l) => l.slice(1).map((q, i) => [l[i], q])), front = EDGE.filter(([a, b]) => [a, b].every((q) => a75.P.some((r) => near(q, r))));
  const flat = front.filter(([a, b]) => Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]));
  for (const [lines, t] of [[SHARED, 0.5], [flat, 0.36], [all, 0.5]]) { const k = toHouse(lines); span(p, k.a, k.b, feet(k.L), { t, size: 5.5 }); }
  const across = EDGE.filter(([a, b]) => Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0])).map((l) => toHouse([l])).sort((a, b) => a.L - b.L);
  for (const [east, t] of [[true, 0.5], [false, 0.36]]) { const k = across.find((q) => q.b[0] > SITE.house.x === east); span(p, k.a, k.b, feet(k.L), { t, size: 5.5 }); }
  p.note(["EXISTING HOUSE", `${SITE.house.w}′ × ${SITE.house.d}′ BLOCK WALLS`], [1243, 1036], [49, 6], 5.5);
  p.note('OUTBUILDINGS', [1234, 1131], [-34, 14], 5.5);
  p.note(['DRIVE, TO DELPS RD', 'ACROSS LOT 8'], [1262, 874], [32, 3], 5.5);
  p.say('LOT 59', [1140, 1165], 9, { bold: true });
  p.say('LOT 75', [1335, 978], 9, { bold: true });
  p.say('LOT 8', [1190, 875], 6, { color: 'faint' });
  p.say('LOT 9', [1400, 875], 6, { color: 'faint' });
  p.say('LOT 60', [1400, 1110], 6, { color: 'faint' });
  p.title('AT THE HOUSE, ENLARGED', 'Distances are the shortest from the block walls to each lot line and to the nearest stream', [X, ny - 20]);
  scaleBar(p, [X + (m.x1 - m.x0) * NEAR - 100 * NEAR - 14, ny - 22], NEAR, 20, 5);

  // ---------- key and notes ----------
  let y = ny - 58; const kx = X, key = (put, str) => { put(y); p.text(str, [kx + 40, y], TXT.note, { align: -1 }); y -= 10.5; };
  p.text('KEY', [kx, y], 7, { align: -1, bold: true }); y -= 12;
  key((v) => p.heavy.push([[kx, v], [kx + 32, v], 1.8]), 'EDGE OF THE PROPERTY (LOTS 59 AND 75)');
  key((v) => p.raw('beyond', [kx, v], [kx + 32, v]), "NEIGHBORS' LOT LINES");
  key((v) => p.water.push([[kx, v], [kx + 32, v], 1.5, true]), 'STREAM');
  key((v) => { for (let t = 0; t < 32; t += 4) p.water.push([[kx + t, v], [kx + t + 2.2, v], 1.2, true]); }, 'STREAM, HIDDEN (CULVERT OR UNDER A DRIVE)');
  key((v) => { p.raw('contour', [kx, v], [kx + 32, v]); p.text('750', [kx + 16, v], 4.4, { color: 'contour' }); }, 'GROUND CONTOUR, FEET ABOVE SEA LEVEL, EVERY 10 FT');
  let v = ny - 58; const nx = X + 262, L = SITE.checks.map((c) => [c.wrote, feet(dist(c.from, c.to))]);
  p.text('NOTES', [nx, v], 7, { align: -1, bold: true }); v -= 12;
  for (const s of [
    ...L.map(([a, b]) => `“${a}” BY HAND ON THE PRINTOUT: ${b} HERE, STREAM TO STREAM.`),
    'LOTS, STREAMS AND CONTOURS: NORTHAMPTON COUNTY GIS.',
    'HOUSE, OUTBUILDINGS AND DRIVE: TRACED FROM THE',
    "COUNTY'S AERIAL PHOTOS, GOOD TO ABOUT 3 FT.",
    'NOT A SURVEY. HAVE THE LOT LINES AND STREAMS',
    'SURVEYED BEFORE RELYING ON ANY DISTANCE.',
  ]) { p.text(s, [nx, v], TXT.note, { align: -1 }); v -= 9; }
  return p.build(colors, z);
}
