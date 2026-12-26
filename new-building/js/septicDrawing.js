import { Pen, TXT, rect } from './drawingPen.js';
import { draw, span, scaleBar, compass, bedOf, toeOf, mound, box, dist, onto, pairs, inside, sides, feet, fromHouse, LOTS, MINE, EDGE, HOUSE, WELL } from './siteDrawing.js';
import SITE from '../rooms/siteMap.js';
import S from '../rooms/septicPlan.js';

// The Septic sheet: where a sand mound can go once every setback is kept, the one drawn, a
// backup spot, and a cross section of the mound.
const PLAN = 1.9, BOTH = 0.62, SEC = 1.2; // sheet inches per foot, per foot, per inch
export const lines = [...SITE.streams, ...SITE.hidden].map(pairs).flatMap((l) => l.slice(1).map((q, i) => [l[i], q]));
const drive = pairs(SITE.drive.line).slice(1).map((q, i) => [pairs(SITE.drive.line)[i], q]);
export const to = (q, segs) => segs.reduce((m, [a, b]) => Math.min(m, dist(q, onto(q, a, b))), Infinity);
const home = sides(HOUSE);
// how far a point is from each thing it has to keep clear of
const away = (q) => ({ stream: to(q, lines), well: dist(q, WELL), line: to(q, EDGE), drive: Math.max(0, to(q, drive) - SITE.drive.width / 2), house: inside(HOUSE, q) ? 0 : to(q, home) });
export const round = (P) => sides(P).flatMap(([a, b]) => Array.from({ length: 41 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / 40, a[1] + ((b[1] - a[1]) * i) / 40]));
export const nearest = (shapes) => shapes.flatMap(round).map(away).reduce((m, d) => Object.fromEntries(Object.keys(d).map((k) => [k, Math.min(d[k], m[k] ?? Infinity)])), {});
const fits = (q) => { if (!MINE.some((l) => inside(l.P, q))) return false; const d = away(q); return Object.keys(S.needs).every((k) => d[k] >= S.needs[k]); };

// the ground in a window that every setback leaves, in rows a foot deep
export function zone(p, w, step) {
  for (let y = w.y0; y < w.y1; y += step) {
    let from = null;
    for (let x = w.x0; x <= w.x1; x += step) {
      const ok = x < w.x1 && fits([x + step / 2, y + step / 2]);
      if (ok && from === null) from = x;
      if (!ok && from !== null) { p.tints.push({ pts: rect(from, y, x, Math.min(w.y1, y + step * 1.05)).map((q) => p.p(q)), color: 'zone' }); from = null; }
    }
  }
}
export const dash = (p, pts, on = 5, off = 2.5) => pts.slice(1).forEach((q, i) => p.dashed('thin', pts[i], q, on, off));
const pipe = (p, pts, w = 1.3) => pts.slice(1).forEach((q, i) => p.metal([pts[i], q], w));

export function drawSeptic(colors, z) {
  const p = new Pen(), w = { x0: 1010, y0: 880, x1: 1300, y1: 1110 }, W = (w.x1 - w.x0) * PLAN, H = (w.y1 - w.y0) * PLAN, X = W + 46;
  const [one, two] = S.spots, tanks = S.tanks.map((t) => box(...fromHouse(t.east, t.north), t.w, t.d, SITE.house.turn));

  // ---------- spot 1 ----------
  draw(p, w, PLAN, 0, 0, true, { mounds: false, under: () => zone(p, w, 1) });
  // 100′ from the well
  { const ring = Array.from({ length: 181 }, (_, i) => [WELL[0] + S.needs.well * Math.cos((i * Math.PI) / 90), WELL[1] + S.needs.well * Math.sin((i * Math.PI) / 90)]);
    let run = [];
    const show = () => { if (run.length > 1) for (let i = 1; i < run.length; i += 2) p.raw('thin', p.p(run[i - 1]), p.p(run[i])); run = []; };
    for (const q of ring) if (q[0] > w.x0 && q[0] < w.x1 && q[1] > w.y0 && q[1] < w.y1) run.push(q); else show();
    show();
    p.text("100′ FROM THE WELL", p.p([WELL[0] + 104 * Math.cos(3.5), WELL[1] + 104 * Math.sin(3.5)]), TXT.note, { turn: 3.5 - Math.PI * 1.5 }); }
  mound(p, one, true);
  dash(p, [...bedOf(one, S.bed.longest), bedOf(one, S.bed.longest)[0]], 3, 2);
  // house sewer, tanks and the pressure line
  pipe(p, [fromHouse(...S.sewer), fromHouse(S.sewer[0], S.tanks[0].north + 2.5)]);
  pipe(p, [fromHouse(15.5, S.tanks[0].north), fromHouse(12, S.tanks[1].north)]);
  dash(p, [fromHouse(6, S.tanks[1].north), ...S.mains[0]], 6, 2);
  for (const t of tanks) p.cut(t, null, 1);
  { const { x0, x1, roof } = S.porch; dash(p, [[x0, -20], [x0, roof], [x1, roof], [x1, -20]].map((q) => fromHouse(...q)), 3, 2); }
  const bed = bedOf(one), close = (segs) => { let b = { L: Infinity }; for (const h of round(bed)) for (const [c, d] of segs) { const q = onto(h, c, d), L = dist(h, q); if (L < b.L) b = { L, a: h, b: q }; } return b; };
  { const west = lines.filter(([a]) => a[0] < 1090), south = lines.filter(([a]) => a[0] > 1130);
    for (const [segs, t] of [[west, 0.55], [south, 0.62], [[[WELL, WELL]], 0.34], [EDGE, 0.5]]) { const k = close(segs); span(p, k.a, k.b, feet(Math.floor(k.L)), { t, size: 7, bold: true }); } }
  p.note(['BED OF STONE, 10′ × 60′', '(DASHED: ROOM FOR 90′ IF THE', 'SOIL DRAINS SLOWLY)'], [1106, 918], [62, -22], 5.5);
  p.note(['TOE OF THE MOUND,', "ABOUT 29′ × 79′"], toeOf(one)[2], [-60, 34], 5.5);
  p.note(S.tanks[0].name, fromHouse(22, -41), [60, -12], 5.5);
  p.note(S.tanks[1].name, fromHouse(8, -42), [22, -38], 5.5);
  p.note(['EXISTING SEWER OUT', 'THE SOUTH WALL'], fromHouse(20, -27), [58, 6], 5.5);
  p.note(['PRESSURE LINE, IN A', 'SLEEVE UNDER THE DRIVE'], [1150, 978], [30, -26], 5.5);
  p.note('WELL HEAD', WELL, [26, 12], 5.5);
  p.say('HOUSE', [SITE.house.x, SITE.house.y - 1], 7, { bold: true });
  p.say('LOT 59', [1066, 1078], 8, { bold: true });
  p.say('LOT 75', [1262, 946], 8, { bold: true });
  compass(p, [W - 38, H - 40], 21);
  p.title('SEPTIC PLAN, SPOT 1', "Green: the only ground near the house that keeps every setback. Distances run from the edge of the bed of stone", [0, -20]);
  scaleBar(p, [W - 60 * PLAN - 18, -36], PLAN, 20, 3);

  // ---------- both spots ----------
  const v = { x0: 780, y0: 880, x1: 1300, y1: 1300 }, vh = (v.y1 - v.y0) * BOTH, vy = H - vh, vw = (v.x1 - v.x0) * BOTH;
  draw(p, v, BOTH, X, vy, false, { under: () => zone(p, v, 2) });
  dash(p, [fromHouse(6, S.tanks[1].north), ...S.mains[1]], 4, 2);
  p.note(['SPOT 1', 'ANDOVER SOIL'], [one.x, one.y], [-46, 8], 5.5);
  p.note(['SPOT 2 (BACKUP)', 'BUCHANAN SOIL'], [two.x, two.y], [12, 46], 5.5);
  p.note('HOUSE', HOUSE[2], [2, 9], 5);
  p.say('LOT 57', [822, 1050], 5, { color: 'faint' });
  compass(p, [X + vw - 22, vy + vh - 22], 11);
  p.title('BOTH SPOTS', 'Spot 2 has far more room, but its pressure line has to cross the west stream', [X, vy - 18]);
  scaleBar(p, [X + vw - 100 * BOTH - 18, vy - 36], BOTH, 50, 2);

  // ---------- the setbacks ----------
  const tx = X + vw + 34, cols = [0, 118, 158, 198], A = nearest([bedOf(one)]), B = nearest([bedOf(two)]), T = nearest(tanks);
  let y = H - 6;
  const row = (cells, bold = false) => { cells.forEach((s, i) => p.text(s, [tx + cols[i], y], bold ? 5.4 : TXT.note, { align: -1, bold })); p.raw(bold ? 'thin' : 'light', [tx, y - 5.5], [tx + 232, y - 5.5]); y -= 11.5; };
  const ft = (n) => `${Math.floor(n)}′`;
  p.text('SETBACKS', [tx, y], 7, { align: -1, bold: true }); y -= 15;
  row(['BED OF STONE TO', 'NEEDS', 'SPOT 1', 'SPOT 2'], true);
  for (const [k, name] of [['stream', 'NEAREST STREAM'], ['well', 'YOUR WELL'], ['line', 'PROPERTY LINE'], ['drive', 'DRIVEWAY'], ['house', 'HOUSE']]) row([name, ft(S.needs[k]), ft(A[k]), ft(B[k])]);
  y -= 6;
  row(['TANKS TO', 'NEEDS', 'DRAWN'], true);
  for (const [k, name] of [['stream', 'NEAREST STREAM'], ['well', 'YOUR WELL'], ['line', 'PROPERTY LINE'], ['drive', 'DRIVEWAY'], ['house', 'HOUSE']]) row([name, ft(S.tankNeeds[k]), ft(T[k])]);
  y -= 6;
  p.text('NOTES', [tx, y], 7, { align: -1, bold: true }); y -= 12;
  for (const s of [
    'PRELIMINARY: NOT A PERMIT DESIGN.',
    '1. THE SOIL DECIDES. THE STATE REFUSES A PERMIT WHERE',
    '   ROCK, HARDPAN OR A HIGH WATER TABLE IS WITHIN 20″ OF',
    '   THE SURFACE. ANDOVER SOIL IS POORLY DRAINED AND MAY',
    '   FAIL; BUCHANAN IS A LITTLE BETTER. DIG TEST PITS',
    '   AT SPOT 1, THEN AT SPOT 2.',
    '2. SIZED FOR 400 GALLONS A DAY (UP TO 3 BEDROOMS) AND',
    '   SOIL THAT PERCS AT 3 TO 30 MINUTES AN INCH: 600 SQ FT.',
    '   90′ OF BED WOULD SERVE UP TO 60 MINUTES AN INCH.',
    '3. SPOT 1 LIES ACROSS THE LINE BETWEEN LOTS 59 AND 75:',
    '   JOIN THE TWO LOTS ON ONE DEED FIRST, OR ASK THE',
    '   TOWNSHIP WHAT IT WILL ACCEPT.',
    '4. STREAMS ARE THE COUNTY MAP’S LINES. THE TOWNSHIP',
    '   MEASURES FROM THE TOP OF THE BANK: SURVEY THEM.',
    '5. KEEP 100′ FROM NEIGHBORS’ WELLS AND 10′ FROM WATER',
    '   LINES TOO. NEITHER IS ON THE COUNTY MAP.',
  ]) { p.text(s, [tx, y], TXT.note, { align: -1 }); y -= 8.2; }

  // ---------- the mound, cut across ----------
  const c = S.section, h = (S.bed.w * 12) / 2, top = c.sand + c.stone, sh = h + c.shoulder, toe = sh + 2 * top, cx = X + vw / 2 + 4, cy = 52;
  p.view(SEC * 0.72, cx, cy);
  const L = -toe - 14, R = toe + 14;
  p.cut([[-toe, 0], [-sh, top], [-h, top + c.cover], [0, top + c.cover + 3], [h, top + c.cover], [sh, top], [toe, 0]], null, 1.1);
  p.cut([[-h - 2 * c.sand, 0], [-h, c.sand], [h, c.sand], [h + 2 * c.sand, 0]], 'concrete', 0.7);
  p.cut(rect(-h, c.sand, h, top), 'foam', 0.7);
  for (const u of [-30, 30]) { const o = p.p([u, c.sand + 7]), on = (k) => [o[0] + 1.7 * Math.cos((k * Math.PI) / 6), o[1] + 1.7 * Math.sin((k * Math.PI) / 6)], ring = Array.from({ length: 12 }, (_, k) => on(k)); p.fills.push(ring); ring.forEach((q, k) => p.heavy.push([q, on(k + 1), 0.7])); }
  p.line('thin', [L, 0], [R, 0]);
  p.dashed('thin', [L, -c.limit], [R, -c.limit], 5, 3);
  p.dims([-toe, -sh, -h, h, sh, toe], p.p([0, -c.limit])[1] - 14, { from: p.p([0, 0])[1] - 3 });
  p.dims([-c.limit, 0, c.sand, top, top + c.cover], p.p([R, 0])[0] + 12, { upright: true, from: p.p([R, 0])[0] + 2, side: 1 });
  p.note(['TOPSOIL AND GRASS,', '12″ MINIMUM'], [-h + 20, top + c.cover - 3], [-72, 20], 5);
  p.note(['TWO PRESSURE PIPES IN 10″', 'OF STONE, FABRIC OVER'], [30, c.sand + 7], [6, 44], 5);
  p.note(['CLEAN SAND, 28″ HERE,', '12″ MINIMUM'], [14, c.sand - 9], [-16, 52], 5);
  p.note(['BERM OF CLAYEY SOIL,', '3′ WIDE, SIDES 2 TO 1'], [sh - 4, top - 14], [6, 32], 5);
  p.text('GROUND, PLOWED FIRST, NOT DUG OUT', p.p([-toe - 12, -7]), 4.4, { align: -1 });
  p.text('HARDPAN OR HIGH WATER, 20″ DOWN AT THE LEAST: 48″ OF GOOD SOIL AND SAND ABOVE IT', p.p([-toe - 12, -c.limit + 6]), 4.4, { align: -1 });
  p.cells.push({ x0: p.p([L, 0])[0], x1: p.p([R, 0])[0], y0: p.p([0, -c.limit])[1], y1: p.p([0, top + 20])[1], s: SEC * 0.72 });
  p.title('THE MOUND, CUT ACROSS', 'Deeper soil at the test pits means less sand and a lower mound', [X, -20]);
  return p.build(colors, z);
}
