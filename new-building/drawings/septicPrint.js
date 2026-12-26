// The pages of septic-mound-location.pdf, drawn in the browser (see makeSeptic.mjs): the viewer's
// own site drawing in black on white, in points, at engineer's scales, with lettering to print.
import { Pen, fig, rect } from '../js/drawingPen.js';
import { draw, mound, bedOf, toeOf, box, clipShape, middle, compass, dist, onto, feet, fromHouse, LOTS, MINE, EDGE, SHARED, HOUSE, WELL } from '../js/siteDrawing.js';
import { lines, to, nearest, zone, dash, round } from '../js/septicDrawing.js';
import SITE from '../rooms/siteMap.js';
import S from '../rooms/septicPlan.js';

const [W, H, M] = [792, 612, 30], DATE = 'December 26, 2026', ADDRESS = '3088 Delps Road, Danielsville, PA';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const n = (v) => +v.toFixed(2);
const T = (x, y, s, size = 8, { b = false, a = 'start', c = '#000', halo = false, turn = 0 } = {}) => `<text x="${n(x)}" y="${n(y)}" font-size="${size}" text-anchor="${a}" fill="${c}"${b ? ' font-weight="700"' : ''}${halo ? ' stroke="#fff" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"' : ''}${turn ? ` transform="rotate(${n(turn)} ${n(x)} ${n(y)})"` : ''}>${esc(s)}</text>`;
const L = (x0, y0, x1, y1, w = 0.5, c = '#000') => `<line x1="${n(x0)}" y1="${n(y0)}" x2="${n(x1)}" y2="${n(y1)}" stroke="${c}" stroke-width="${w}"/>`;
const wrap = (s, k) => s.split(' ').reduce((o, w) => { if ((o.at(-1) + ' ' + w).length > k) o.push(w); else o[o.length - 1] = `${o.at(-1)} ${w}`.trim(); return o; }, ['']);
const list = (x, y, items, k, size = 8, lh = 10.4) => { let s = ''; for (const it of items) { if (it.startsWith('#')) { y += 5; s += T(x, y, it.slice(1), 9.5, { b: true }); y += 13; continue; } for (const [i, l] of wrap(it, k).entries()) { s += T(x, y, l, size, {}); y += lh; } y += 3; } return [s, y]; };

// what a Pen has collected, as SVG; the pen's origin (0, 0) goes to the page at (x, y), y up
const INK = { land: '#eceee8', zone: '#bfe3bf', pond: '#d3e7f4', contour: '#94793a', faint: '#777' };
function svg(p, x, y, small = 6.4) {
  const q = ([u, v]) => `${n(x + u)},${n(y - v)}`, path = (list) => { let d = ''; for (let i = 0; i < list.length; i += 2) d += `M${q(list[i])}L${q(list[i + 1])}`; return d; }, poly = (P) => `M${P.map(q).join('L')}Z`;
  const seg = (l, c, w) => (l.length ? `<path d="${path(l)}" stroke="${c}" stroke-width="${w}" fill="none"/>` : '');
  let s = p.tints.map((t) => `<path d="${poly(t.pts)}" fill="${INK[t.color]}"${t.color === 'zone' ? ' shape-rendering="crispEdges"' : ''}/>`).join('');
  s += seg(p.contour, INK.contour, 0.45);
  for (const [a, b, w, on] of p.water) s += `<path d="${path([a, b])}" stroke="${on ? '#1f6fae' : '#8db9d6'}" stroke-width="${w}" stroke-linecap="round"/>`;
  s += seg(p.setback ?? [], '#1f6fae', 0.7) + seg(p.beyond, '#8a8a8a', 0.45);
  s += p.fills.map((P) => `<path d="${poly(P)}" fill="#fff"/>`).join('') + seg(p.light, '#777', 0.35);
  s += p.heavy.map(([a, b, w]) => `<path d="${path([a, b])}" stroke="#000" stroke-width="${w}" stroke-linecap="square"/>`).join('') + seg(p.thin, '#000', 0.5);
  for (const w of p.words) { const size = Math.max(small, w.size), [u, v] = [x + w.x, y - w.y]; s += T(u, v, w.str, size, { b: w.bold, a: w.align < 0 ? 'start' : w.align ? 'end' : 'middle', c: INK[w.color] ?? '#000', halo: true, turn: w.upright ? -90 : (-w.turn * 180) / Math.PI }).replace('<text ', '<text dominant-baseline="central" '); }
  return s;
}
const bar = (x, y, s, step, k) => Array.from({ length: k }, (_, i) => `<rect x="${n(x + i * step * s)}" y="${y}" width="${n(step * s)}" height="4" fill="${i % 2 ? '#fff' : '#000'}" stroke="#000" stroke-width="0.5"/>`).join('') + Array.from({ length: k + 1 }, (_, i) => T(x + i * step * s, y + 13, i === k ? `${i * step} ft` : i * step, 7.5, { a: 'middle' })).join('');
// the sheet's frame and title strip
function sheet(no, title, scale, body) {
  const y = H - M - 40;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}pt" height="${H}pt" font-family="Arial, 'Liberation Sans', Helvetica, sans-serif">${body}
  <rect x="${M}" y="${M}" width="${W - 2 * M}" height="${H - 2 * M}" fill="none" stroke="#000" stroke-width="1.2"/>${L(M, y, W - M, y, 1)}
  ${T(M + 8, y + 16, 'PROPOSED SAND MOUND SEPTIC SYSTEM', 11, { b: true })}${T(M + 8, y + 30, `${ADDRESS} · Moore Township, Northampton County · Parcels G4 1 59 and G4 1 75`, 8)}
  ${L(470, y, 470, H - M)}${T(478, y + 16, title, 10, { b: true })}${T(478, y + 30, scale, 8)}
  ${L(672, y, 672, H - M)}${T(680, y + 16, `Sheet ${no} of 3`, 10, { b: true })}${T(680, y + 30, DATE, 8)}</svg>`;
}
const stamp = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="30" fill="none" stroke="#000" stroke-width="1"/>${T(x + w / 2, y + 12.5, 'PRELIMINARY, FOR REVIEW', 9.5, { b: true, a: 'middle' })}${T(x + w / 2, y + 23.5, 'Not a survey. Not a permit design.', 7.5, { a: 'middle' })}`;
const one = S.spots[0], tanks = S.tanks.map((t) => box(...fromHouse(t.east, t.north), t.w, t.d, SITE.house.turn));
const A = nearest([bedOf(one)]), B = nearest(tanks), ft = (v) => `${Math.floor(v)}′`;

function location() {
  const p = new Pen(), w = SITE.frame, s = 72 / 300, h = (w.y1 - w.y0) * s, mw = (w.x1 - w.x0) * s;
  draw(p, w, s, 0, 0, false, { mounds: false });
  mound(p, one, false);
  for (const l of LOTS) {
    if (l.mine) continue;
    const pad = 8 / s, shape = clipShape(l.P, { x0: w.x0 + pad, y0: w.y0 + pad, x1: w.x1 - pad, y1: w.y1 - pad });
    if (shape.length < 3) continue;
    const { q, r } = middle(shape, SITE.neighborBuildings);
    if (r * s < 8) continue;
    p.say(r * s < 17 ? [l.lot] : [`${l.block} ${l.lot}`, `${l.acres} ac`], [q[0], q[1] + (r * s < 17 ? 0 : 4 / s)], 6, { color: 'faint' });
  }
  p.say(['LOT G4 1 59', '10.28 ac'], [735, 1640], 9, { bold: true });
  for (const r of SITE.roads) p.text(r.name, p.p([r.x, r.y]), 7, { turn: (r.turn * Math.PI) / 180 });
  p.note(['LOT G4 1 75', '0.51 ac'], [1165, 921], [-62, -40], 7);
  p.note(['PROPOSED', 'SAND MOUND'], [1097, 948], [-56, 20], 8);
  p.note('WELL', WELL, [-40, 24], 7);
  p.note('HOUSE', HOUSE[1], [42, 22], 7);
  p.note('GARAGE', [1279, 1148], [26, 14], 7);
  compass(p, [mw - 38, h - 40], 20);
  const x = M + 8, y = M + 14 + h;
  const [notes] = list(x + mw + 16, M + 60, [
    '#PROPERTY', ADDRESS, 'Moore Township, Northampton County', 'Tax map G4, block 1, lots 59 and 75', '10.79 acres together, from the county’s GIS',
    '#PROPOSED', 'A new elevated sand mound, with a new septic tank and pump tank, southwest of the existing house.', 'The house is an existing 40′ × 20′ block building being remodeled: 2 bedrooms, with a second story added.',
    '#REQUEST', 'Preliminary review of the mound’s location and setbacks, before soil testing by the township’s sewage enforcement officer.',
    '#SOURCES', 'Lots, streams and 10′ contours: Northampton County GIS. Buildings and drive: traced from the county’s aerial photos, good to about 3′. Well: located by the owner.',
  ], 45);
  const oy = 430, line = (k, name) => T(x + mw + 16, oy + k * 22, name, 8) + L(x + mw + 58, oy + k * 22 + 1.5, W - M - 10, oy + k * 22 + 1.5);
  return sheet(1, 'Property and location', 'Scale 1″ = 300′', svg(p, x, y) + bar(x + 6, y + 12, s, 100, 6) + stamp(x + mw + 16, M + 12, W - M - 10 - x - mw - 16) + notes + line(0, 'Owner') + line(1, 'Phone') + line(2, 'Signed') + line(3, 'Date'));
}

function plan() {
  const p = new Pen(), w = { x0: 1000, y0: 872, x1: 1290, y1: 1122 }, s = 72 / 40, h = (w.y1 - w.y0) * s, mw = (w.x1 - w.x0) * s;
  draw(p, w, s, 0, 0, true, { mounds: false, under: () => zone(p, w, 1) });
  // the 100′ lines from the streams and the well
  p.setback = [];
  for (const f of [(q) => to(q, lines) - S.needs.stream, (q) => dist(q, WELL) - S.needs.well]) {
    const g = 2.5, nx = Math.round((w.x1 - w.x0) / g), ny = Math.round((w.y1 - w.y0) / g), v = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: ny + 1 }, (_, j) => f([w.x0 + i * g, w.y0 + j * g])));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], hit = [];
      if (!MINE.some((l) => middleIn(l.P, [w.x0 + (i + 0.5) * g, w.y0 + (j + 0.5) * g]))) continue;
      c.forEach((a, k) => { const b = c[(k + 1) % 4], [m, r] = [v[a[0]][a[1]], v[b[0]][b[1]]]; if (m > 0 !== r > 0) { const t = m / (m - r); hit.push([w.x0 + (a[0] + (b[0] - a[0]) * t) * g, w.y0 + (a[1] + (b[1] - a[1]) * t) * g]); } });
      if (hit.length === 2) p.setback.push(p.p(hit[0]), p.p(hit[1]));
    }
  }
  mound(p, one, true);
  const bed = bedOf(one);
  // porch, sewer, tanks and pressure line
  { const { x0, x1, roof } = S.porch; dash(p, [[x0, -20], [x0, roof], [x1, roof], [x1, -20]].map((q) => fromHouse(...q)), 3, 2); }
  p.metal([fromHouse(...S.sewer), fromHouse(S.sewer[0], S.tanks[0].north + 2.5)], 1.2);
  p.metal([fromHouse(15.5, S.tanks[0].north), fromHouse(12, S.tanks[1].north)], 1.2);
  dash(p, [fromHouse(6, S.tanks[1].north), ...S.mains[0]], 6, 2);
  for (const t of tanks) p.cut(t, null, 1);
  // distances from the bed of stone
  const span = (a, b, str, t) => {
    const [u, v] = [p.p(a), p.p(b)], d = dist(u, v), e = [(v[0] - u[0]) / d, (v[1] - u[1]) / d];
    p.raw('thin', u, v);
    for (const [q, k] of [[u, 1], [v, -1]]) p.heavy.push([q, [q[0] + (e[0] * 6 - e[1] * 2) * k, q[1] + (e[1] * 6 + e[0] * 2) * k], 0.7], [q, [q[0] + (e[0] * 6 + e[1] * 2) * k, q[1] + (e[1] * 6 - e[0] * 2) * k], 0.7]);
    p.text(str, [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t], 10.5, { bold: true });
  };
  const near = (segs) => { let b = { L: Infinity }; for (const q of round(bed)) for (const [c, d] of segs) { const r = onto(q, c, d), D = dist(q, r); if (D < b.L) b = { L: D, a: q, b: r }; } return b; };
  for (const [segs, t] of [[lines.filter(([a]) => a[0] < 1090), 0.55], [lines.filter(([a]) => a[0] > 1130), 0.62], [[[WELL, WELL]], 0.6], [EDGE, 0.55]]) { const k = near(segs); span(k.a, k.b, ft(k.L), t); }
  p.note(['PROPOSED SAND MOUND', 'bed of stone 10′ × 60′,', 'about 29′ × 79′ overall'], toeOf(one)[2], [-24, 66], 8);
  dash(p, [...bedOf(one, S.bed.longest), bedOf(one, S.bed.longest)[0]], 3, 2);
  p.note(['DASHED: ROOM TO', 'LENGTHEN THE BED TO 90′'], [1098.5, 912], [-50, -32], 7.5);
  p.note(['SEPTIC TANK,', '900 GAL MIN.'], fromHouse(22, -42), [22, -32], 7.5);
  p.note('PUMP TANK', fromHouse(8, -42), [14, -46], 7.5);
  p.note(['PRESSURE LINE, IN A', 'SLEEVE UNDER DRIVE'], [1158, 984], [18, -52], 7.5);
  p.note(['EXISTING', 'SEWER'], fromHouse(20, -32), [62, 6], 7.5);
  p.note(['NEW', 'PORCH'], fromHouse(39, -24), [22, 14], 7.5);
  p.note('EXISTING WELL', WELL, [20, 16], 8);
  p.say(['EXISTING HOUSE', '40′ × 20′'], [SITE.house.x, SITE.house.y + 2.5], 7.5, { bold: true });
  p.text('GRAVEL DRIVE', p.p([1187.5, 1078]), 7, { turn: 1.22 });
  p.text('STREAM', p.p([1047, 1088]), 8, { color: null, turn: 1.0 });
  p.text('STREAM', p.p([1234, 916]), 8, {});
  p.text('100′ FROM WELL', p.p([1113, 1062]), 7, { turn: 1.72 });
  p.text('100′ FROM STREAM', p.p([1149, 1013]), 7, { turn: 0.98 });
  p.say('LOT 59', [1078, 1108], 11, { bold: true });
  p.say('LOT 75', [1262, 948], 11, { bold: true });
  p.text('LINE BETWEEN LOTS 59 AND 75', p.p([1236, 1000.5]), 6.5, { turn: 0.252 });
  compass(p, [mw - 34, h - 36], 18);
  const x = M + 8, y = M + 12 + h, sx = x + mw + 12, right = W - M - 8, cols = [0, right - sx - 58, right - sx];
  let ty = M + 58, t = '';
  const row = (c, b = false) => { t += T(sx, ty, c[0], 8, { b }) + T(sx + cols[1], ty, c[1], 8, { b, a: 'end' }) + T(sx + cols[2], ty, c[2], 8, { b, a: 'end' }) + L(sx, ty + 3.5, right, ty + 3.5, b ? 0.9 : 0.3); ty += 13; };
  row(['Mound’s stone bed to', 'Setback', 'Shown'], true);
  for (const [k, name] of [['stream', 'Nearest stream'], ['well', 'Well'], ['line', 'Property line'], ['drive', 'Driveway'], ['house', 'House']]) row([name, ft(S.needs[k]), ft(A[k])]);
  ty += 8;
  row(['Tanks to', 'Setback', 'Shown'], true);
  for (const [k, name] of [['stream', 'Nearest stream'], ['well', 'Well'], ['line', 'Property line'], ['drive', 'Driveway'], ['house', 'House']]) row([name, ft(S.tankNeeds[k]), ft(B[k])]);
  row(['New porch', '10′', ft(Math.abs(S.tanks[0].north + S.tanks[0].d / 2 - S.porch.roof))]);
  ty += 12;
  t += `<rect x="${sx}" y="${ty - 7}" width="14" height="8" fill="${INK.zone}" stroke="#000" stroke-width="0.4"/>` + T(sx + 20, ty, 'Ground that keeps every setback', 8); ty += 14;
  t += L(sx, ty - 3, sx + 14, ty - 3, 0.8, '#1f6fae') + T(sx + 20, ty, '100′ from a stream or the well', 8); ty += 14;
  t += L(sx, ty - 3, sx + 14, ty - 3, 2) + T(sx + 20, ty, 'Property line', 8); ty += 14;
  t += L(sx, ty - 3, sx + 14, ty - 3, 0.6, INK.contour) + T(sx + 20, ty, 'Ground contour, 750′ elevation', 8); ty += 12;
  const [notes] = list(sx, ty, [
    '#NOTES', 'Setbacks to the mound run from the edge of its bed of stone, 25 Pa. Code § 73.13(c).',
    'Streams are the county map’s lines. The 100′ is to be checked in the field from the top of the bank.',
    'The mound crosses the line between lots 59 and 75.', 'Neighbors’ wells and buried water lines are still to be located.',
  ], 42, 7.6, 9.6);
  return sheet(2, 'Mound location and setbacks', 'Scale 1″ = 40′, printed at actual size', svg(p, x, y, 7) + bar(x + 6, y + 12, s, 20, 6) + stamp(sx, M + 10, right - sx) + t + notes);
}
const middleIn = (P, [x, y]) => P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0] ? !t : t; }, false);

function section() {
  const p = new Pen(), c = S.section, s = 1.5, h = (S.bed.w * 12) / 2, top = c.sand + c.stone, sh = h + c.shoulder, toe = sh + 2 * top, R = toe + 12;
  p.view(s, 0, 0);
  p.cut([[-toe, 0], [-sh, top], [-h, top + c.cover], [0, top + c.cover + 3], [h, top + c.cover], [sh, top], [toe, 0]], null, 1.3);
  p.cut([[-h - 2 * c.sand, 0], [-h, c.sand], [h, c.sand], [h + 2 * c.sand, 0]], 'concrete', 0.8);
  p.cut(rect(-h, c.sand, h, top), 'foam', 0.8);
  for (const u of [-30, 30]) { const o = p.p([u, c.sand + 7]), on = (k) => [o[0] + 2.4 * Math.cos((k * Math.PI) / 8), o[1] + 2.4 * Math.sin((k * Math.PI) / 8)], ring = Array.from({ length: 16 }, (_, k) => on(k)); p.fills.push(ring); ring.forEach((q, k) => p.heavy.push([q, on(k + 1), 0.8])); }
  p.line('thin', [-R, 0], [R, 0]);
  p.dashed('thin', [-R, -c.limit], [R, -c.limit], 6, 4);
  const across = [-toe, -sh, -h, h, sh, toe], down = [-c.limit, 0, c.sand, top, top + c.cover], dy = -c.limit * s - 20, dx = R * s + 14;
  for (let i = 0; i < across.length; i++) { const u = across[i] * s; p.raw('light', [u, -3], [u, dy - 4]); p.raw('thin', [u - 2.5, dy - 2.5], [u + 2.5, dy + 2.5]); if (i) { p.raw('thin', [across[i - 1] * s, dy], [u, dy]); p.text(fig(across[i] - across[i - 1]), [(across[i - 1] * s + u) / 2, dy + 7], 8.5); } }
  p.raw('thin', [-toe * s, dy - 18], [toe * s, dy - 18]); for (const k of [-1, 1]) p.raw('thin', [k * toe * s - 2.5, dy - 20.5], [k * toe * s + 2.5, dy - 15.5]); p.text(fig(2 * toe), [0, dy - 11], 8.5, { bold: true });
  for (let i = 0; i < down.length; i++) { const v = down[i] * s; p.raw('light', [R * s + 3, v], [dx + 4, v]); p.raw('thin', [dx - 2.5, v - 2.5], [dx + 2.5, v + 2.5]); if (i) { p.raw('thin', [dx, down[i - 1] * s], [dx, v]); p.text(fig(down[i] - down[i - 1]), [dx + 8, (down[i - 1] * s + v) / 2], 8.5, { align: -1 }); } }
  p.note(['TOPSOIL AND GRASS,', '12″ MINIMUM'], [-h + 14, top + c.cover - 4], [-84, 26], 8);
  p.note(['CLEAN SAND, 12″ MINIMUM', '(28″ OVER A 20″ LIMITING ZONE)'], [4, c.sand - 9], [-14, 84], 8);
  p.note(['2 PRESSURE PIPES IN 10″ OF', 'STONE, FABRIC OVER'], [30, c.sand + 7], [10, 62], 8);
  p.note(['BERM OF CLAYEY SOIL, 3′ AT', 'THE TOP, SIDES 2 TO 1'], [sh - 2, top - 12], [24, 46], 8);
  p.text('GROUND: PLOWED, NOT DUG OUT', [-R * s, -8], 7.5, { align: -1 });
  p.text('LIMITING ZONE (HARDPAN OR HIGH WATER), TO BE FOUND BY TEST PIT', [-R * s, -c.limit * s + 7], 7.5, { align: -1 });
  p.text('48″ MINIMUM FROM THE STONE TO THE LIMITING ZONE', [R * s, -8], 7.5, { align: 1 });
  const x = 372, y = 172, cy = 304;
  const [a] = list(M + 10, cy, ['#DESIGN BASIS',
    'Daily flow: 400 gallons, the state’s figure for a home of up to 3 bedrooms (§ 73.16). The house will have 2.',
    'Stone bed: 600 square feet, 10′ × 60′, at 1.50 square feet per gallon for a percolation rate of 3 to 30 minutes per inch.',
    'If the soil is slower, the location has room for a 90′ bed: 900 square feet, enough for up to 60 minutes per inch.',
    'Septic tank: 900 gallons minimum (§ 73.31). Pump tank and pressure dosing to the mound.'], 58);
  const [b] = list(M + 258, cy, ['#STILL TO BE DONE',
    'Soil test pit and percolation tests with the township’s sewage enforcement officer. The county’s soils layer shows map unit AnB here, taken to be Andover, a poorly drained soil, so the test pit comes first.',
    'Field survey of the lot lines, the ground’s slope and the top of the stream banks.',
    'Neighbors’ wells, buried water lines, wetlands and flood mapping.',
    'Final design and the on-lot sewage permit.'], 56);
  const fx = 520, fy = cy + 5;
  let f = T(fx, fy, 'TOWNSHIP COMMENTS', 9.5, { b: true });
  for (let i = 0; i < 6; i++) f += L(fx, fy + 24 + i * 19, W - M - 10, fy + 24 + i * 19, 0.4);
  f += T(fx, fy + 158, 'Reviewed by', 8) + L(fx + 50, fy + 159, W - M - 10, fy + 159) + T(fx, fy + 180, 'Date', 8) + L(fx + 50, fy + 181, W - M - 10, fy + 181);
  return sheet(3, 'Mound section and design basis', 'Section scale 1″ = 4′, printed at actual size', svg(p, x, y, 7.5) + T(M + 10, M + 18, 'THE MOUND, CUT ACROSS', 10, { b: true }) + a + b + f);
}
export const pages = () => [location(), plan(), section()];
