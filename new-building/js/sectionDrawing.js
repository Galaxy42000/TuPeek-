import { Pen, TXT, GAP, rect, fmtFt } from './drawingPen.js';
import { callout, detailSheet, parts, patio, pipe, porchParts, RIDGE, ridgeVent } from './detailDrawings.js';
export { planDetails } from './detailDrawings.js';

// The blueprint's two cross sections (Section A: west to east, Section B: north to south),
// drawn flat from the config the model is built from, with every layer of the walls, floors
// and roof, dimensions, and lettered bubbles that point to the enlarged details
// (js/detailDrawings.js). For a house whose config
// has `sections` (version 12: block on a slab, insulated inside, a framed floor over it).
//   cfg.sections = { ew: z of the east–west cut, ns: x of the north–south cut }
// Inches, y up from the finished first floor; across the sheet, plan x (A) or z (B).

// The first floor's outside wall, cut: face at `o`, inward direction `k` (+1 or -1); openings
// [[bottom, top]] are cut out. Upwards from the footing to the joists.
function blockWall(p, P, o, k, gaps = []) {
  const u = (d) => o + k * d, { t, L, BT, JB, CH, slab, foot } = P, a = t + L.depth, b = a + L.strap, c = b + L.board;
  const spans = (y0, y1) => { let list = [[y0, y1]]; for (const [g0, g1] of gaps) list = list.flatMap(([q, r]) => (g1 <= q || g0 >= r ? [[q, r]] : [[q, g0], [g1, r]].filter(([m, n]) => n - m > 0.1))); return list; };
  for (const [y0, y1] of spans(foot, BT)) { p.cut(rect(u(0), y0, u(t), y1), 'block'); for (let y = BT - 8; y > y0 + 1; y -= 8) if (y < y1 - 1) p.line('thin', [u(0), y], [u(t), y]); }
  p.cut(rect(u(0), BT, u(7.25), JB), null);
  for (const y of [BT, JB - 1.5, JB - 3]) p.cut(rect(u(0), y, u(7.25), y + 1.5), 'wood', 0.5);
  p.batts([u(0.3), BT + 1.6], [u(0.3), JB - 3.1], [k * 6.6, 0]);
  for (const [y0, y1] of spans(slab, CH)) {
    p.cut(rect(u(t), y0, u(a), y1), 'foam', 0.4);
    p.cut(rect(u(a), y0, u(b), y1), null, 0.4);
    p.cut(rect(u(b), y0 === slab ? y0 + 0.5 : y0, u(c), y1), 'gypsum', 0.4);
  }
  // the footing under it: not seen yet, so dashed
  const f = [[u(-5), foot], [u(t + 5), foot], [u(t + 5), foot - 8], [u(-5), foot - 8]];
  f.forEach((q, i) => p.dashed('thin', q, f[(i + 1) % 4], 4, 2.5));
}
// a second-floor stud wall, cut: from y0 to `top` (a height, or one at each face), outside face `o`
function studWall(p, o, k, y0, top, { gap = null, batts = true, plates = true, inside = 0.5, ply = 0.5, stud = 5.5 } = {}) {
  const u = (d) => o + k * d, w = ply + stud + inside;
  for (const [a, b] of gap ? [[y0, gap[0]], [gap[1], top]] : [[y0, top]]) {
    p.cut(rect(u(0), a, u(w), b), null);
    if (ply) p.line('thin', [u(ply), a], [u(ply), b]);
    p.line('thin', [u(w - inside), a], [u(w - inside), b]);
    const lo = a === y0 ? a + 1.5 : a, hi = b === top && plates ? b - 3 : b, head = gap && a === gap[1];
    if (plates || a === y0) p.cut(rect(u(ply), a, u(ply + stud), a + 1.5), 'wood', 0.4);
    if (b === top && plates) for (const y of [b - 1.5, b - 3]) p.cut(rect(u(ply), y, u(ply + stud), y + 1.5), 'wood', 0.4);
    if (gap && b === gap[0]) p.cut(rect(u(ply), b - 1.5, u(ply + stud), b), 'wood', 0.4);
    if (head) p.cut(rect(u(ply), a + 1, u(ply + 4.5), a + 8.25), 'wood', 0.5);
    else if (batts) p.batts([u(ply + 0.2), lo + 0.2], [u(ply + 0.2), hi - 0.2], [k * (stud - 0.4), 0]);
  }
}
const windowCut = (p, o, k, w, y0, y1) => { const u = (d) => o + k * d; for (const y of [y0, y1 - 2]) p.cut(rect(u(1), y, u(4.5), y + 2), null, 0.5); for (const d of [2.3, 3]) p.line('thin', [u(d), y0 + 2], [u(d), y1 - 2]); p.line('beyond', [u(w), y0], [u(w), y1]); };
const windowBeyond = (p, a, y0, w, h, mid = 0) => { p.loop('beyond', rect(a, y0, a + w, y0 + h)); p.loop('beyond', rect(a + 2, y0 + 2, a + w - 2, y0 + h - 2)); for (let i = 1; i < mid; i++) p.line('beyond', [a + (w * i) / mid, y0 + 2], [a + (w * i) / mid, y0 + h - 2]); };
function earth(p, y, a, b) { p.line('thin', [a, y], [b, y]); for (let u = a + 4; u < b - 8; u += 26) for (let i = 0; i < 3; i++) p.line('light', [u + i * 3, y - 1], [u + i * 3 - 5, y - 6]); }
// the slab and plank floor between a and b, with trenches [a, b, pipe at, pipe depth, size] cut through and patched
function slabCut(p, P, a, b, trenches, bottom) {
  p.cut(rect(a, P.slab - P.slabT, b, P.slab), 'concrete');
  for (const [q, r, at, y, d] of trenches) {
    p.cut(rect(q, P.slab - P.slabT, r, P.slab), 'gypsum');
    p.line('thin', [q, P.slab - P.slabT], [q, bottom], [r, bottom], [r, P.slab - P.slabT]);
    pipe(p, at, y, d);
  }
  p.cut(rect(a + 3.25, P.slab, b - 3.25, 0), null, 0.4);
}

// ---------- Section A: west to east, looking north ----------
function sectionA(cfg) {
  const p = new Pen(), P = parts(cfg), z = cfg.sections.ew, { W, F2, CH, JB, JT, slab, G, WT, g, drop } = P, IN1 = P.t + 3.25, peak = g.ridgeY - drop;
  const beam = [g.ridgeY - 1.35 - P.R.ridgeBeam.depth, g.ridgeY - 1.35], K = P.R.rake;
  // beyond: the north walls' windows and door, the low side of the ceiling, the skylights
  for (const [walls, f] of [[cfg.walls, 0], [P.U.walls, F2]]) for (const w of walls) if (w.exterior && w.z0 === 0 && w.x1 - w.x0 > 20) for (const o of w.openings || []) if (!o.shape) windowBeyond(p, w.x0 + o.at, f + (o.bottom ?? 0), o.width, o.height, o.width > 40 && o.type === 'window' ? 2 : 0);
  p.line('beyond', [6.5, WT], [W - 6.5, WT]);
  for (const [x0, z0, x1, z1] of P.U.skylights) { const a = g.h(z0) - drop, b = g.h(z1) - drop; p.loop('beyond', rect(x0, a, x1, b)); p.loop('beyond', rect(x0 + 2, a + 2, x1 - 2, b - 2)); }
  p.line('beyond', [IN1, 4], [W - IN1, 4]);
  // the ground, slab and first floor
  earth(p, G, -90, 0); earth(p, G, W, W + 60);

  slabCut(p, P, P.t, W - P.t, [], cfg.slabWork.bottom);
  const sf = cfg.walls.find((w) => w.id === 'East wall').openings[0];
  blockWall(p, P, 0, 1);
  blockWall(p, P, W, -1, [[sf.bottom, sf.bottom + sf.height]]);
  windowCut(p, W, -1, IN1, sf.bottom, sf.bottom + sf.height);
  const inner = (walls, y0, y1) => { for (const w of walls) if (!w.exterior && w.x1 - w.x0 < 12 && w.z0 < z && w.z1 > z) studWall(p, w.x0, 1, y0, y1, { ply: 0.5, stud: w.x1 - w.x0 - 1, batts: false }); };
  inner(cfg.walls, 0, CH);
  // the second floor: joists end on, subfloor, floor and ceiling
  // bath 2's drain: cut across in the joist space over bath 1's wall, and, beyond, where it
  // comes west through the joists
  const run = cfg.plumbing.find((q) => q.id === 'Bath 2 main').path, k = run.findIndex((q) => q[2] > z), t = (z - run[k - 1][2]) / (run[k][2] - run[k - 1][2]), drain = [run[k][0], run[k - 1][1] + (run[k][1] - run[k - 1][1]) * t], [far, near] = [run[k - 2], run[k - 1]];
  p.cut(rect(0, JB, W, JT), null);
  p.cut(rect(0, JB, 1.5, JT), 'wood', 0.5); p.cut(rect(W - 1.5, JB, W, JT), 'wood', 0.5);
  for (let x = P.F.x0 + 0.75; x < W - P.t + 0.1; x += P.F.spacing) { p.cut(rect(x - 0.75, JB, x + 0.75, JT), 'wood', 0.5); if (x < 145) { const b = Math.abs(x + 6 - drain[0]) < 6 ? drain[1] + 2.4 : JB + 0.3; p.batts([x + 1, b], [x + 11, b], [0, JB + 10.3 - b]); } }
  for (const r of [-1.75, 1.75]) p.dashed('thin', [near[0], near[1] + r], [far[0], far[1] + r], 2.4, 1.4);
  pipe(p, ...drain, 3.5);
  p.cut(rect(0, JT, W, JT + 0.75), null, 0.5); p.cut(rect(0, JT + 0.75, W, F2), null, 0.3);
  p.cut(rect(IN1, CH, W - IN1, JB), 'gypsum', 0.4);
  // the patio's floor: a layer that falls away from the house, and the pavers over it
  const deck = patio(P);
  p.cut([[6.5, F2], [deck.pw.x0, F2], [deck.pw.x0, deck.bed(deck.pw.x0)], [6.5, F2 + 0.05]], null, 0.3); p.cut(rect(6.5, deck.top - 0.75, deck.pw.x0, deck.top), null, 0.5);
  // the second-floor walls, up to the ridge
  const top = beam[0], [pw] = P.U.walls.filter((w) => w.id === 'Patio wall');
  studWall(p, 0, 1, F2, top, { batts: false, plates: false });
  studWall(p, pw.x0, 1, F2, top, { plates: false });
  inner(P.U.walls, F2, peak);
  studWall(p, W, -1, F2, top, { plates: false });
  // the posts under the ridge beam, in the walls the cut runs through
  for (const [a, w] of [[0.5, 5.5], [pw.x0 + 0.5, 5.5], [W - 6, 5.5], ...P.U.walls.filter((q) => q.id.startsWith('Bath 2 |')).map((q) => [q.x0 + 0.5, 3.5])]) { const post = rect(a, F2 + 1.5, a + w, top); p.cut(post, null, 0.6); p.hatch(post, 90, 1.4); }
  // the roof along the ridge: beam, rafter ends and deck, ceiling
  p.cut(rect(-K, beam[1], W + K, g.ridgeY), null);
  const cap = [g.ridgeY + RIDGE.lift, g.ridgeY + RIDGE.lift + RIDGE.t];
  p.hatch(rect(-K, g.ridgeY, W + K, cap[0]), 90, 3); p.cut(rect(-K, cap[0], W + K, cap[1]), null, 0.5); // the ridge vent's perforated closure beyond, under its cap
  p.cut(rect(-K, beam[0], W + K, beam[1]), 'grain');
  for (const [a, b] of [[6.5, pw.x0], [pw.x1, W - 6.5]]) p.cut(rect(a, peak, b, peak + 1.5), 'gypsum', 0.4);
  for (const x of [-K, W + K - 0.75]) p.cut(rect(x, g.ridgeY - 10, x + 0.75, g.ridgeY + 0.6), null, 0.5);

  // names, notes
  const name = (s, x, y) => p.say(s, [x, y], TXT.room, { bold: true });
  name('BEDROOM 1', 81, 62); name('KITCHEN, DINING & LIVING', 365, 62); name('SCREENED PATIO', 78, F2 + 122); name('BATH 2', 186, F2 + 122); name('BEDROOM 2', 347, F2 + 122);
  p.note(['GLULAM RIDGE BEAM, 5⅛″ WIDE.', 'DEPTH AND POSTS BY ENGINEER'], [W - 60, beam[0] + 6], [-34, -34]);
  p.note(['VENTED RIDGE CAP, FULL LENGTH'], [W + 4, cap[1]], [26, 14]);
  p.note(['POSTS UNDER THE BEAM, IN THE WALLS'], [pw.x1 - 3, F2 + 150], [-26, 8]);
  p.note(['2×12 JOISTS AT 12″, ¾″ SUBFLOOR'], [260.6, JB + 6], [14, -28]);
  p.note(['R-38 BATTS UNDER THE PATIO'], [62, JB + 5], [12, -28]);
  p.note(['4″ SLAB (EXISTING)'], [300, slab - 2], [16, -22]);
  p.note(['BATH 2\'S 3″ DRAIN, WEST THROUGH', 'FIVE JOISTS, THEN SOUTH'], [167, far[1] - 1.5], [63, -36]);
  p.note(['16′ KITCHEN WINDOW.', 'STEEL LINTEL BY ENGINEER'], [W - 5, 91], [-26, 6]);
  // dimensions: heights, west and east, then across the bottom and the top
  p.dims([P.slab - P.slabT, 0, P.BT, JB, F2, WT, peak, g.ridgeY], -38, { upright: true, from: -4 });
  p.dims([G, F2, g.ridgeY], -38 - GAP * 1.7, { upright: true });
  p.dims([sf.bottom, sf.bottom + sf.height, F2], W + 14, { upright: true, from: W + 3, side: 1 });
  p.dims([0, CH], W + 14 + GAP * 1.2, { upright: true, side: 1 });
  p.dims([F2, peak], W + 14 + GAP * 1.2, { upright: true, side: 1 });
  p.dims([0, CH], 225, { upright: true }); p.dims([F2, peak], 425, { upright: true });
  p.dims([deck.top, F2 + 40, F2 + 90], 38, { upright: true });
  for (const [y, s] of [[G, 'GROUND'], [0, '1ST FLOOR'], [P.BT, 'TOP OF BLOCK'], [CH, 'CEILING'], [F2, '2ND FLOOR'], [WT, 'CEILING AT THE EAVES'], [peak, 'CEILING AT THE RIDGE'], [g.ridgeY, 'ROOF PEAK']]) p.level(y, W + 48, s, y === G);
  const br = cfg.walls.find((w) => w.id === 'Bedroom 1 east wall'), b = P.foot - 22, up = P.U.walls.find((w) => w.id.startsWith('Bath 2 |'));
  p.dims([0, P.t, IN1, br.x0, br.x1, W - IN1, W - P.t, W], b, { from: P.foot - 10 });
  p.dims([0, W], b - 30, { from: b - 24 });
  p.dims([0, 6.5, pw.x0, pw.x1, up.x0, up.x1, W - 6.5, W], g.ridgeY + 16, { side: 1, from: g.ridgeY + 3 });
  p.dims([-K, 0, W, W + K], g.ridgeY + 46);
  p.title('SECTION A: WEST TO EAST, LOOKING NORTH', `CUT ALONG THE RIDGE, ${fmtFt(z)} FROM THE OUTSIDE OF THE NORTH WALL`, [0, b - 48]);

  // the bubbles
  callout(p, 'N', [W - 4, sf.bottom], 13, [W - 34, sf.bottom - 14]); callout(p, 'P', [6, F2 + 4], 15, [-19, F2 + 29]); callout(p, 'Q', [pw.x0 + 2, F2 + 4], 14, [pw.x0 - 22, F2 + 25]);
  callout(p, 'R', [-9, g.ridgeY - 6], 13, [-20, g.ridgeY - 40]);
  callout(p, 'T', [5, 40], 9, [32, 34]); callout(p, 'U', [W - 3, F2 + 48], 9, [W - 30, F2 + 48]); callout(p, 'V', [br.x0 + 2, 40], 9, [br.x0 + 29, 34]); callout(p, 'X', [140.4, JB + 4.5], 7, [176, 84]);
  return p;
}

// ---------- Section B: north to south, looking east ----------
function sectionB(cfg) {
  const p = new Pen(), P = parts(cfg), X = cfg.sections.ns, { D, W, F2, CH, JB, JT, slab, G, WT, g, drop, deck, raft, R } = P, IN1 = P.t + 3.25, h = g.h, peak = g.ridgeY - drop;
  const st = cfg.stairs[0], porch = cfg.fixtures.find((f) => f.id === 'Front porch'), canopy = cfg.fixtures.find((f) => f.id === 'Awning (north)'), hole = P.U.floorHoles[0], gd = P.U.guards[0];
  const sky = P.U.skylights.find((s) => s[0] < X && s[2] > X), hall = P.U.walls.find((w) => w.id.startsWith('Rooms south wall')), north = P.U.walls.find((w) => w.id.startsWith('North wall')), win = north.openings.find((o) => north.x0 + o.at < X && north.x0 + o.at + o.width > X);
  const pz = porch.z + porch.depth, O = R.overhang, po = pz - (porch.postInset ?? 2), pf = cfg.stoneSteps.find((q) => q.id === 'Front porch floor').box[3]; // the porch's roof, its posts' outside face, its floor's edge
  // beyond: the east walls' windows, the laundry's door, the rest of the stair, the north canopy
  for (const [walls, f] of [[cfg.walls, 0], [P.U.walls, F2]]) for (const w of walls) if (w.exterior && w.x1 === W && w.z1 - w.z0 > 20) for (const o of w.openings || []) windowBeyond(p, w.z0 + o.at, f + o.bottom, o.width, o.height, o.width > 100 ? 4 : 2);
  const lw = P.U.walls.find((w) => w.id === 'Laundry west wall'), ld = lw.openings[0];
  windowBeyond(p, lw.z0 + ld.at, F2, ld.width, ld.height);
  const rise = st.rise / st.risers, step = (st.top - st.bottom) / (st.risers - 1), n = Math.min(st.risers - 1, Math.floor((X - st.bottom) / step) + 1), ty = n * rise;
  for (let i = n + 1; i <= st.risers; i++) p.line('beyond', [st.z0, i * rise], [st.z1, i * rise]);
  for (const v of [st.z0, st.z0 + 2, st.z1 - 2, st.z1]) p.line('beyond', [v, ty], [v, F2]);
  p.line('beyond', [IN1, 4], [D - IN1, 4]);
  p.loop('beyond', [[0, canopy.bottom], [-canopy.depth, canopy.bottom], [-canopy.depth, canopy.bottom + canopy.thickness], [0, canopy.bottom + canopy.thickness + canopy.slope * canopy.depth]]);
  p.loop('beyond', rect(po - porch.postSize, porch.postBase, po, porchParts(cfg).beam[0]));
  // the ground, porch floor and slab
  earth(p, G, -90, 0); earth(p, G, pf, pz + 60);
  p.cut(rect(D, porch.postBase - 2.4, pf, porch.postBase), 'gypsum', 0.5);
  earth(p, porch.postBase - 6.5, D, pf);
  const [[m0, q0, oz], [m1, q1]] = cfg.plumbing.find((q) => q.id === 'Kitchen and laundry line').path, drain = [oz, q0 + ((X - m0) / (m1 - m0)) * (q1 - q0)];
  slabCut(p, P, P.t, D - P.t, [], cfg.slabWork.bottom);
  blockWall(p, P, 0, 1); blockWall(p, P, D, -1);
  // the stair: the tread the cut goes through, on its two stringers, with its rail
  p.cut(rect(st.z0, ty - 1.5, st.z1, ty), 'grain', 0.6);
  for (const v of [st.z0 + 1, st.z1 - 3]) p.cut(rect(v, ty - 11, v + 2, ty - 1.5), null, 0.6);
  p.line('thin', [st.z0 + 1.5, ty], [st.z0 + 1.5, ty + 35]); p.cut(rect(st.z0 + 0.3, ty + 34.5, st.z0 + 2.7, ty + 36.5), null, 0.6);
  // the second floor: a joist seen from the side, the stairwell's headers, subfloor, ceiling
  p.cut(rect(1.5, JB, hole.z0 - 4.5, JT), 'none', 0.6);
  p.cut(rect(0, JB, 1.5, JT), 'wood', 0.5); p.cut(rect(D - 1.5, JB, D, JT), 'wood', 0.5);
  for (const a of [hole.z0 - 4.5, hole.z1]) for (let i = 0; i < 3; i++) p.cut(rect(a + i * 1.5, JB, a + (i + 1) * 1.5, JT), 'wood', 0.4);
  p.cut(rect(0, JT, hole.z0, JT + 0.75), null, 0.5); p.cut(rect(0, JT + 0.75, hole.z0, F2), null, 0.3);
  p.cut(rect(hole.z1, JT, D, F2), null, 0.5);
  p.cut(rect(IN1, CH, hole.z0, JB), 'gypsum', 0.4);
  // the second-floor walls, hall wall and stairwell guard
  studWall(p, 0, 1, F2, WT, { gap: [F2 + win.bottom, F2 + win.bottom + win.height] });
  windowCut(p, 0, 1, 6.5, F2 + win.bottom, F2 + win.bottom + win.height);
  studWall(p, D, -1, F2, WT);
  const hc = (v) => h(v) - drop;
  p.cut([[hall.z0, F2], [hall.z1, F2], [hall.z1, hc(hall.z1)], [hall.z0, hc(hall.z0)]], null);
  for (const v of [hall.z0 + 0.5, hall.z1 - 0.5]) p.line('thin', [v, F2], [v, hc(v)]);
  p.cut(rect(hall.z0 + 0.5, F2, hall.z1 - 0.5, F2 + 1.5), 'wood', 0.4);
  const gz = gd.from[1];
  p.line('thin', [gz, F2 + 4], [gz, F2 + gd.height - 2]);
  for (const y of [F2 + 2.5, F2 + gd.height - 2]) p.cut(rect(gz - 1.2, y, gz + 1.2, y + 2), null, 0.6);
  // siding, down over the short wall to the top of the block
  p.cut(rect(-0.75, P.BT - 0.5, 0, F2 + win.bottom), null, 0.3); p.cut(rect(-0.75, F2 + win.bottom + win.height, 0, P.soffit), null, 0.3);
  p.cut(rect(D, porch.bottom + porch.thickness + porch.slope * porch.depth, D + 0.75, P.soffit), null, 0.3);
  // the roof: each slope from its eave to the ridge beam
  const half = R.ridgeBeam.width / 2, vk = (P.soffit + 0.5 + raft - R.plate) / R.pitch, y1 = P.soffit + 0.5;
  for (const south of [false, true]) {
    const v = (q) => (south ? D - q : q), band = (a, b, q, r) => [[v(a), h(v(a)) - q], [v(b), h(v(b)) - q], [v(b), h(v(b)) - r], [v(a), h(v(a)) - r]];
    const holes = !south && sky ? [sky[1], sky[3]] : null, runs = holes ? [[-O, holes[0]], [holes[1], g.vm - half]] : [[-O, g.vm - half]];
    for (const [a, b] of runs) {
      if (a === -O) p.cut([[v(a + 0.75), h(v(a + 0.75)) - deck], [v(b), h(v(b)) - deck], [v(b), h(v(b)) - raft], [v(vk), y1], [v(a + 0.75), y1]], null, 0.7);
      else p.cut(band(a, b, deck, raft), null, 0.7);
      p.cut(band(a, b === g.vm - half ? b - RIDGE.slot : b, 0, deck), null, 0.6); // (open beside the ridge beam)
      const c = Math.max(a, 6.5) + (a > 0 ? 3 : 0), e = b - (holes && b === holes[0] ? 3 : 0), vent = deck + 1.75 * P.sec;
      p.line('thin', [v(c), h(v(c)) - vent], [v(e), h(v(e)) - vent]);
      p.batts([v(c), h(v(c)) - vent - 0.2], [v(e), h(v(e)) - vent - 0.2], [0, -(raft - vent - 0.5)]);
      p.cut(band(Math.max(a, 6.5), b === g.vm - half ? g.vm : b, raft, drop), 'gypsum', 0.4);
    }
    if (holes) {
      p.cut(band(holes[0] - 3, holes[0], deck, raft), 'wood', 0.5); p.cut(band(holes[1], holes[1] + 3, deck, raft), 'wood', 0.5);
      for (const [a, b] of [[holes[0] - 1.5, holes[0]], [holes[1], holes[1] + 1.5]]) p.cut(band(a, b, -6 * P.sec, 0), 'wood', 0.5);
      p.cut(band(holes[0] - 2.5, holes[1] + 2.5, -7.4 * P.sec, -6 * P.sec), null, 0.6);
      p.line('beyond', [holes[0], hc(holes[0])], [holes[0], h(holes[0])]); p.line('beyond', [holes[1], hc(holes[1])], [holes[1], h(holes[1])]);
    }
    // the double plate the rafters are notched over, soffit, fascia and gutter
    for (const y of [WT - 3, WT - 1.5]) p.cut(rect(v(0.5), y, v(6), y + 1.5), 'wood', 0.5);
    p.cut(rect(v(-O + 0.75), P.soffit - 0.5, v(0), P.soffit), null, 0.4);
    p.cut(rect(v(-O), P.soffit - 0.5, v(-O + 0.75), h(v(-O)) - 0.4), null, 0.5);
    const q = R.gutters.runs[south ? 1 : 0].top - 0.5; p.line('thin', [v(-O - 0.4), q], [v(-O - 0.4), q - 5], [v(-O - 4), q - 5], [v(-O - 6.2), q - 2], [v(-O - 6.2), q], [v(-O - 0.4), q]);
  }
  const bt = g.ridgeY - 1.35;
  p.cut(rect(g.vm - half, bt - R.ridgeBeam.depth, g.vm + half, bt), 'wood', 0.9);
  ridgeVent(p, g, 0.6);
  // the porch roof
  const pb = porch.bottom, pt = pb + porch.thickness, ph = pt + porch.slope * porch.depth, Q = porchParts(cfg);
  p.cut([[D, pb], [pz, pb], [pz, pt], [D, ph]], null, 0.8); p.line('thin', [D + 2, pb + 1], [pz - 2, pb + 1]); p.line('thin', [D + 2, ph - 1.8], [pz - 2, pt - 1.3]);
  p.cut(rect(D, pb, D + 2, ph), 'wood', 0.5); p.cut(rect(pz - 2, pb, pz, pt), 'wood', 0.5); p.cut(rect(Q.bc - 2.6, Q.beam[0], Q.bc + 2.6, Q.beam[1]), 'wood', 0.5);

  // names, notes
  const name = (s, x, y) => p.say(s, [x, y], TXT.room, { bold: true });
  name('KITCHEN, DINING & LIVING', 105, 62); name('BEDROOM 2', 92, F2 + 103); name('HALL', 172, F2 + 58); name('PORCH', D + 32, 50); name('STAIR', 215, 34);
  p.note(['2×12 RAFTERS AT 16″, R-30 BATTS (9½″),', '1¾″ VENT GAP ABOVE THEM'], [200, h(200) - 8], [44, 40]);
  p.note(['BLACK STANDING-SEAM METAL', 'ON ⅝″ PLYWOOD'], [150, h(150)], [34, 26]);
  p.note(['GLULAM RIDGE BEAM,', 'SIZE BY ENGINEER'], [g.vm - 1, bt - 9], [-12, -35]);
  p.note(['VENTED RIDGE CAP'], [g.vm - 1, g.ridgeY + 1.5], [-8, 12]);
  p.note(['SKYLIGHT ON A 2×6 CURB'], [sky[1] + 26, h(sky[1] + 26) + 8], [-24, 30]);
  p.note(['2×12 JOISTS AT 12″, ¾″ SUBFLOOR'], [60, JB + 5], [12, -26]);
  p.note(['4″ SLAB (EXISTING)'], [100, slab - 2], [14, -22]);
  pipe(p, ...drain, 3.5);
  p.note(['NEW DRAIN OUTSIDE,', 'UNDER THE PAVERS'], [drain[0] + 1, drain[1] - 1], [26, -7]);
  p.note(['EXISTING FOOTING: SIZE AND DEPTH NOT KNOWN.', 'DIG TO CHECK'], [D + 3, P.foot - 4], [22, 4]);
  // the slope of each roof: the two of the house, the porch's and the north awning's
  const mark = (v, y, up, pitch, r = 24) => { const k = r * pitch, a = v - (up * r) / 2, b = v + (up * r) / 2; p.line('thin', [a, y], [b, y + k], [a, y + k], [a, y]); p.say('12', [v, y + k + 4.6], TXT.dim); p.say(String(+(pitch * 12).toFixed(1)), [a - up * 5, y + k / 2], TXT.dim); };
  for (const v of [8, D - 4]) mark(v, h(v) + 16, v < g.vm ? 1 : -1, R.pitch);
  mark(D + porch.depth * 0.56, pt + porch.slope * porch.depth * 0.44 + 8, -1, porch.slope);
  mark(-canopy.depth / 2, canopy.bottom + canopy.thickness + (canopy.slope * canopy.depth) / 2 + 5, 1, canopy.slope);
  // dimensions
  p.dims([slab - P.slabT, 0, P.BT, JB, F2, WT, peak, g.ridgeY], -62, { upright: true, from: -4 });
  p.dims([G, F2, P.soffit], -62 - GAP * 1.7, { upright: true });
  p.dims([G, g.ridgeY], -62 - GAP * 2.8, { upright: true });
  const s0 = F2 + win.bottom, s1 = s0 + win.height;
  p.dims([F2, s0, s1], 26, { upright: true }); p.dims([0, CH], 58, { upright: true }); p.dims([F2, peak], g.vm + 22, { upright: true });
  p.dims([F2, F2 + gd.height], gz - 9, { upright: true });
  p.dims([0, ty], 200, { upright: true });
  const e = pz + 14; p.dims([porch.postBase, pb, ph], e, { upright: true, from: pz + 3, side: 1 });
  for (const [y, s] of [[G, 'GROUND'], [0, '1ST FLOOR'], [P.BT, 'TOP OF BLOCK'], [CH, 'CEILING'], [F2, '2ND FLOOR'], [P.soffit, 'SOFFIT'], [WT, 'CEILING AT THE EAVES'], [peak, 'CEILING AT THE RIDGE'], [g.ridgeY, 'ROOF PEAK']]) p.level(y, e + 20, s, y === G);
  p.dims([0, 6.5, hall.z0, hall.z1, gz, D - 6.5, D], F2 + 74, {});
  const b = P.foot - 22;
  p.dims([0, P.t, IN1, D - IN1, D - P.t, D, po, pz], b, { from: P.foot - 10 });
  p.dims([0, D, pz], b - 30, { from: b - 24 });
  p.dims([-O, 0, D, D + O], g.ridgeY + 26, {});
  p.title('SECTION B: NORTH TO SOUTH, LOOKING EAST', `CUT THROUGH THE STAIR, ${fmtFt(X)} FROM THE OUTSIDE OF THE WEST WALL`, [-60, b - 48]);

  // the bubbles
  callout(p, 'C', [4, 0], 13, [28, 21]); callout(p, 'J', [9, 60], 8, [30, 60]); callout(p, 'D', [4, 110], 17, [27, 88]); callout(p, 'E', [-14, P.soffit + 6], 24, [-34, 182]); callout(p, 'H', [2, s0], 10, [-30, s0 + 4]);
  callout(p, 'F', [g.vm, g.ridgeY - 3], 14, [g.vm + 7, g.ridgeY - 42]); callout(p, 'G', [sky[1], h(sky[1])], 13, [sky[1] + 6, hc(sky[1]) - 19]);
  callout(p, 'K', [D + 3, ph - 2], 13, [D + 24, ph + 28]); callout(p, 'L', [Q.po - 2, pt - 2], 17, [Q.po - 34, 82]); callout(p, 'M', [Q.bc, porch.postBase], 13, [Q.bc - 26, 20]);
  return p;
}

// the drawing on a plane at z, facing south: { group, area } in inches. The group's
// userData.spots lists its bubbles: { letter, x, y, r, to: the sheet a click opens }
export const drawSection = (cfg, which, colors, z) => (which === 'sectionB' ? sectionB(cfg) : which === 'sectionA' ? sectionA(cfg) : detailSheet(cfg, which)).build(colors, z);
