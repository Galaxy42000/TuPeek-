import { gableGeometry } from './roofBuilder.js';
import { Pen, TXT, rect } from './drawingPen.js';

// The blueprint's construction details, each under the letter its bubble carries on the cross
// sections (js/sectionDrawing.js): C to M are cut on Section B and drawn on the sheet
// "Details 1", N to Y on Section A and "Details 2". (A and B are the sections themselves; I and
// O are skipped, as they read like 1 and 0.) Inches: the parts are drawn where they stand in
// the house, then enlarged.
export const SHEETS = { details1: { short: 'D1', section: 'sectionB', name: 'SECTION B' }, details2: { short: 'D2', section: 'sectionA', name: 'SECTION A' } };
export const LETTERS = { details1: 'CDEFGHJKLM', details2: 'NPQRSTUVWXY' };
const sheetOf = (letter) => (LETTERS.details1.includes(letter) ? 'details1' : 'details2');
// a detail's ring and bubble on a section
export const callout = (p, letter, at, ring, spot) => p.callout(at, ring, spot, letter, SHEETS[sheetOf(letter)].short, sheetOf(letter));

// the heights and thicknesses the drawings share
export function parts(cfg) {
  const U = cfg.upper, R = cfg.roof, F = U.floorFraming, L = cfg.insideFoam, g = gableGeometry(R), sec = Math.hypot(1, R.pitch);
  const deck = 1, raft = deck + R.rafterDepth * sec, drop = R.plate + R.pitch * 6.5 - U.floor - U.height; // plumb depths below the roof's surface: deck, rafters' underside, ceiling
  return { cfg, U, R, F, L, g, sec, deck, raft, drop, vent: deck + 1.75 * sec, t: 7.625, slab: cfg.slabWork.top, slabT: cfg.slabWork.t, BT: cfg.blockTop, JB: F.top - F.depth, JT: F.top, F2: U.floor, CH: cfg.ceilingHeight, WT: U.floor + U.height,
    soffit: g.h(g.v0 - R.overhang) - R.fascia, G: cfg.grade, W: R.x1, D: R.z1, foot: -36 };
}
// the front porch's parts: its slope, posts and the beam on them
export function porchParts(cfg) {
  const f = cfg.fixtures.find((q) => q.id === 'Front porch'), D = cfg.roof.z1, pz = f.z + f.depth, po = pz - (f.postInset ?? 2), pb = f.bottom, pt = pb + f.thickness, y = (v) => pt + f.slope * (pz - v);
  const bc = po - f.postSize / 2, beam = y(bc) - 8.2; // the beam's middle, and its top under the rafters
  return { f, D, pz, po, pb, pt, y, bc, beam: [beam - 11.875, beam], floor: cfg.stoneSteps.find((q) => q.id === 'Front porch floor').box[3], base: f.postBase, post: f.postSize };
}
export const pipe = (p, u, y, d) => { for (const r of [d / 2, d / 2 - 0.3]) { const pts = []; for (let i = 0; i <= 20; i++) pts.push([u + r * Math.cos((i * Math.PI) / 10), y + r * Math.sin((i * Math.PI) / 10)]); p.line('thin', ...pts); } };

// The vented ridge, cut across: the plywood and metal stop RIDGE.slot past the ridge beam on
// each side, so air from the gap over the batts gets past the beam, and a metal cap covers the
// opening, held up on perforated closures the air leaves through.
export const RIDGE = { slot: 1.5, cap: 8, lift: 1.3, t: 0.4 };
export function ridgeVent(p, g, weight) {
  const { cap, lift, t } = RIDGE, y = (d) => g.h(g.vm - d);
  p.cut([[g.vm - cap, y(cap) + lift], [g.vm, g.ridgeY + lift], [g.vm + cap, y(cap) + lift], [g.vm + cap, y(cap) + lift + t], [g.vm, g.ridgeY + lift + t], [g.vm - cap, y(cap) + lift + t]], null, weight);
  for (const k of [-1, 1]) { const z = [[g.vm + k * (cap - 1.6), y(cap - 1.6)], [g.vm + k * (cap - 0.6), y(cap - 0.6)], [g.vm + k * (cap - 0.6), y(cap - 0.6) + lift], [g.vm + k * (cap - 1.6), y(cap - 1.6) + lift]]; p.cut(z, null, weight * 0.6); if (p.s > 1) p.hatch(z, 90, 1); }
}

// ---------- the frame each detail is drawn in ----------
const COL = 278; // the width of a detail's place on its sheet
const HEAD = 36; // from a title down to the top of its drawing
// the bubble, title, where it is cut and a scale bar; at (x, y), the cell's top left corner
function heading(p, letter, title, x, y, Z, { from = null, extra = null, wide = 1, back = null } = {}) {
  const sheet = sheetOf(letter), { short, name, section } = SHEETS[sheet], u = x + 23;
  p.view(1, 0, 0);
  p.bubble([x + 9.5, y - 6], letter, short, back ?? section);
  p.title(title, from ?? `CUT ON ${name}`, [u, y]);
  p.cells.push({ x0: x - 4, x1: x + wide * COL - 4, y0: y - 236, y1: y + 10, s: Z });
  const b = y - 20; // one foot, at this detail's scale
  p.metal([[u + 4, b], [u + 4 + 12 * Z, b]], 0.7); for (const q of [0, 6, 12]) p.metal([[u + 4 + q * Z, b - 1.6], [u + 4 + q * Z, b + 1.6]], 0.5);
  p.text('0', [u, b], TXT.note); p.text('1′', [u + 9 + 12 * Z, b], TXT.note);
  if (extra) p.text(extra, [u + 19 + 12 * Z, b], TXT.note, { align: -1, bold: true });
}
// draw the house's (u, top) at the cell's left margin and top, Z times
const place = (p, x, y, Z, u, top) => p.view(Z, x - u * Z, y - HEAD - top * Z);
// strips of insulation, wood and board through a second-floor outside wall between two heights
const last = (r) => r[r.length - 1];
const flat = (p, o, k, d0, d1, y0, y1, kind, w = 0.5) => p.cut(rect(Math.min(o + k * d0, o + k * d1), y0, Math.max(o + k * d0, o + k * d1), y1), kind, w);

// ---------- Details 1: cut on Section B ----------
function wallAtSlab(p, P, x, y) { // C
  const Z = 3, { t, slab, G } = P, a = t + 2, s = a + 0.75, d = s + 0.5;
  heading(p, 'C', 'OUTSIDE WALL AT THE SLAB', x, y, Z);
  place(p, x + 62, y, Z, 0, 24);
  p.cut(rect(0, -18, t, 24), 'block'); for (const q of [-16, -8, 0, 8, 16]) p.line('thin', [0, q], [t, q]);
  p.line('thin', [-9, G], [0, G]); p.hatch(rect(-9, G - 5, 0, G), 60, 4);
  p.cut(rect(t, slab - 4, 27, slab), 'concrete'); p.hatch(rect(t, slab - 9, 27, slab - 4), 60, 9);
  p.cut(rect(d, slab, 27, 0), 'grain', 0.5);
  p.cut(rect(t, slab, a, 24), 'foam', 0.5); p.cut(rect(a, slab, s, 24), 'grain', 0.5); p.cut(rect(s, slab + 0.5, d, 24), 'gypsum', 0.5); p.cut(rect(d, 0, d + 0.6, 4), null, 0.5);
  p.column(x + 158, y - HEAD - 5, [
    [['EXISTING BLOCK, 7⅝″, SEALED OUTSIDE', '(R-1)'], [t - 1, 21]], [['2″ FOIL-FACED FOAM, SEAMS TAPED', '(R-13)'], [t + 1, 18.5]], [['1×3 FURRING STRIP, SEE J'], [a + 0.4, 15]],
    [['½″ DRYWALL, ½″ OFF THE SLAB', '(R-0.5)'], [s + 0.3, 11.5]], [['BASEBOARD'], [d + 0.4, 2.6]], [['PLANK FLOOR'], [20, -0.5]], [['FOAM SEALED DOWN TO THE SLAB'], [t + 1.2, slab + 0.3]], [['4″ SLAB (EXISTING)'], [20, -3.5]], [['GROUND, 4″ BELOW THE FLOOR'], [-1, G]]]);
  const b = p.oy - 18 * Z; p.dims([0, t, a, s, d], b - 8, { from: b - 2 }); p.dims([0, d], b - 40, {});
  p.dims([slab - 4, slab, 0], p.ox - 32, { upright: true, from: p.ox - 28 }); p.dims([G, 0], p.ox - 54, { upright: true });
}
function blockTop(p, P, x, y) { // D
  const Z = 3, { t, BT, JB, JT, F2, CH } = P, a = t + 2, s = a + 0.75, d = s + 0.5;
  heading(p, 'D', 'TOP OF THE BLOCK, SECOND FLOOR', x, y, Z);
  place(p, x + 62, y, Z, 0, 134);
  p.cut(rect(0, 86, t, BT), 'block'); p.line('thin', [0, 88], [t, 88]);
  p.cut(rect(t, 86, a, CH), 'foam', 0.5); p.cut(rect(a, 86, s, CH), 'grain', 0.5); p.cut(rect(s, 86, d, CH), 'gypsum', 0.5);
  p.cut(rect(0, BT, 7.25, JB), null, 0.6); for (const q of [BT, JB - 3, JB - 1.5]) p.cut(rect(0, q, 7.25, q + 1.5), 'wood', 0.6); p.batts([0.3, BT + 1.7], [0.3, JB - 3.2], [6.6, 0]);
  p.metal([[3.6, BT + 2], [3.6, 87]], 0.8); p.metal([[2.6, BT + 1.6], [4.6, BT + 1.6]], 1); // the anchor bolt
  p.cut(rect(1.5, JB, 27, JT), 'grain', 0.6); p.cut(rect(0, JB, 1.5, JT), 'wood', 0.6); p.cut(rect(0, JT, 27, JT + 0.75), null, 0.6); p.cut(rect(6.5, JT + 0.75, 27, F2), 'grain', 0.5); p.cut(rect(d, CH, 27, JB), 'gypsum', 0.5);
  p.cut(rect(0, JT + 0.75, 0.5, 134), 'grain', 0.5); p.cut(rect(0.5, JT + 0.75, 6, 134), null, 0.5); p.cut(rect(0.5, JT + 0.75, 6, JT + 2.25), 'wood', 0.5); p.batts([0.7, JT + 2.5], [0.7, 133.8], [5.1, 0]); p.cut(rect(6, F2, 6.5, 134), 'gypsum', 0.5);
  p.cut(rect(-0.75, BT - 0.5, 0, 134), null, 0.5); p.metal([[-0.1, BT + 4], [-0.1, BT + 0.1], [-1.5, BT - 0.7], [-1.5, BT - 1.4]], 0.9);
  p.column(x + 158, y - HEAD - 3, [
    [['2×6 WALL WITH BATTS, 6½″', '(R-21 BATTS)'], [4, 130]], [['¾″ SUBFLOOR, WOOD FLOOR'], [16, JT + 0.6]], [['2×12 JOIST ON THE SHORT WALL'], [16, JB + 6]], [['½″ DRYWALL CEILING'], [20, CH + 0.4]],
    [['12¾″ WALL OF 2×8s', '(R-21 BATTS + R-13 FOAM)'], [6, BT + 6]], [['TREATED SILL ON FOAM SEAL,', '⅝″ BOLT IN THE GROUTED TOP COURSE'], [4.4, BT + 0.7]], [['METAL FLASHING UNDER THE SIDING,', 'LAPPED OVER THE BLOCK'], [-1.4, BT - 0.8]], [['BLOCK, FOAM, STRIPS AND DRYWALL', '(R-13 FOAM)'], [t + 1, 88]]]);
  p.dims([BT, JB, JT, F2], p.ox - 14, { upright: true, from: p.ox - 6 }); p.dims([BT, F2], p.ox - 42, { upright: true });
  const b = p.oy + 86 * Z; p.dims([0, t, d], b - 8, { from: b - 2 });
}
function eave(p, P, x, y) { // E
  const Z = 2.3, { R, g, deck, raft, drop, vent, soffit, WT } = P, h = g.h, O = R.overhang, v1 = 18, y1 = soffit + 0.5, vk = (y1 + raft - R.plate) / R.pitch, band = (q, r, u0 = 0) => [[u0, h(u0) - q], [v1, h(v1) - q], [v1, h(v1) - r], [u0, h(u0) - r]];
  heading(p, 'E', 'EAVE', x, y, Z);
  place(p, x + 100, y, Z, 0, 252);
  p.cut(rect(0, 206, 0.5, WT - 3), 'grain', 0.5); p.cut(rect(0.5, 206, 6, WT - 3), null, 0.5); p.batts([0.7, 206.2], [0.7, WT - 3.2], [5.1, 0]); p.cut(rect(6, 206, 6.5, WT), 'gypsum', 0.5); p.cut(rect(-0.75, 206, 0, soffit - 0.5), null, 0.5);
  p.cut([[-O + 0.75, h(-O + 0.75) - deck], [v1, h(v1) - deck], [v1, h(v1) - raft], [vk, y1], [-O + 0.75, y1]], null, 0.7);
  p.line('thin', [1, h(1) - vent], [v1, h(v1) - vent]); p.batts([6.5, h(6.5) - vent - 0.2], [v1, h(v1) - vent - 0.2], [0, -(raft - vent - 0.5)]);
  p.cut([[-O, h(-O)], [v1, h(v1)], [v1, h(v1) - deck], [-O, h(-O) - deck]], null, 0.6); p.cut(band(raft, drop, 6.5), 'gypsum', 0.5);
  for (const q of [WT - 3, WT - 1.5]) p.cut(rect(0.5, q, 6, q + 1.5), 'wood', 0.6);
  p.cut(rect(-O + 0.75, soffit - 0.5, 0, soffit), 'grain', 0.5); p.cut(rect(-O, soffit - 0.5, -O + 0.75, h(-O) - 0.6), null, 0.5);
  const q = R.gutters.runs[0].top - 0.5; p.metal([[-O - 0.4, q], [-O - 0.4, q - 5], [-O - 4, q - 5], [-O - 6.2, q - 2], [-O - 6.2, q]], 0.8); p.metal([[-O - 6.2, q + 0.2], [-O + 0.4, q + 0.9]], 0.5);
  const a = vent - 0.9; p.line('thin', [-20, soffit + 2], [-6, h(-6) - a], [4, h(4) - a]); p.line('thin', [1.9, h(4) - a - 2.6], [4, h(4) - a], [0.9, h(4) - a - 0.6]); // the air's way in
  p.column(x + 150, y - HEAD + 2, [
    [['STANDING-SEAM METAL ON ⅝″ PLYWOOD'], [14, h(14) - 0.3]], [['ICE AND WATER BARRIER, 6′ UP FROM THE EDGE'], [10, h(10) - 0.6]], [['1¾″ VENT GAP, OPEN TO THE SOFFIT'], [15, h(15) - deck - 1]], [['BATTS, 9½″, BETWEEN 2×12s', '(R-30)'], [15, h(15) - 9]], [['½″ DRYWALL ON STRIPS'], [16, h(16) - drop + 0.8]],
    [['DOUBLE 2×6 PLATE, RAFTERS NOTCHED', 'AND TIED DOWN OVER IT'], [5, WT - 2]], [['2×6 WALL, SEE U'], [4, 214]], [['VENTED CEDAR SOFFIT'], [-3, soffit - 0.3]]]);
  p.note(['6″ GUTTER AND GUARD'], [-O - 4, q - 4.6], [8, -17]);
  const b = p.oy + 206 * Z; p.dims([-O, 0], b - 16, { from: b + 4 }); p.dims([0, 6.5], b - 8, { from: b - 2 });
}
function ridge(p, P, x, y) { // F
  const Z = 4, w = 14, { g, R, deck, raft, drop, vent } = P, h = g.h, half = R.ridgeBeam.width / 2, bt = g.ridgeY - 1.35;
  heading(p, 'F', 'RIDGE VENT', x, y, Z);
  place(p, x + 6, y, Z, g.vm - w, g.ridgeY + 2);
  for (const k of [-1, 1]) {
    const v = (q) => g.vm + k * q, l = (q) => h(g.vm - q), strip = (q0, q1, a0, b0) => [[v(q0), l(q0) - a0], [v(q1), l(q1) - a0], [v(q1), l(q1) - b0], [v(q0), l(q0) - b0]];
    p.cut(strip(half, w, deck, raft), null, 0.7);
    p.line('thin', [v(half), l(half) - vent], [v(w), l(w) - vent]);
    p.batts([v(half + 0.3), l(half + 0.3) - vent - 0.2], [v(w), l(w) - vent - 0.2], [0, -(raft - vent - 0.5)]);
    p.cut(strip(half + RIDGE.slot, w, 0, deck), null, 0.6);
    p.cut(strip(0, w, raft, drop), 'gypsum', 0.5);
    // the way the air goes: up the gap, through the slot and out under the cap
    const mid = (deck + vent) / 2, q = half + RIDGE.slot / 2, out = [v(RIDGE.cap + 3), l(RIDGE.cap + 3) + 0.65];
    p.line('thin', [v(w - 1), l(w - 1) - mid], [v(q + 0.4), l(q + 0.4) - mid], [v(q), l(q) + 0.65], out); p.line('thin', [out[0] - k * 1.1, out[1] + 1.1], out, [out[0] - k * 1.3, out[1] - 0.1]);
  }
  p.cut(rect(g.vm - half, bt - R.ridgeBeam.depth, g.vm + half, bt), 'wood', 0.9);
  ridgeVent(p, g, 0.7);
  const at = (q, d) => [g.vm + q, h(g.vm - q) - d];
  p.column(x + 134, y - HEAD + 2, [
    [['METAL RIDGE CAP'], at(4, -1.6)], [['PERFORATED CLOSURE, AIR OUT'], at(RIDGE.cap - 1, -0.6)], [['1½″ SLOT IN THE PLYWOOD AND', 'METAL, EACH SIDE OF THE BEAM'], at(half + 0.9, 0.3)], [['1¾″ VENT GAP, FROM THE SOFFIT'], at(12, (deck + vent) / 2)],
    [['BATTS, 9½″', '(R-30)'], at(12, 8)], [['½″ DRYWALL ON STRIPS'], at(12, drop - 0.8)], [['GLULAM RIDGE BEAM, SIZE BY ENGINEER'], [g.vm + 1, bt - R.ridgeBeam.depth + 1]]], 8);
  const b = p.oy + (g.ridgeY - 24) * Z; p.dims([g.vm - half - RIDGE.slot, g.vm - half, g.vm + half, g.vm + half + RIDGE.slot], b - 4, { from: b + 6 });
}
// Along the roof (s) and square to it (n), so the curb stands as it is built. The lower end on
// the left, the upper end on the right; each with its own notes.
function skylight(p, P, x, y) { // G
  const Z = 3.4, m = P.R.pitch, c = 1 / P.sec, si = m / P.sec;
  heading(p, 'G', 'SKYLIGHT ON ITS CURB', x, y, Z, { extra: 'DRAWN ALONG THE SLOPE', wide: 2 });
  const end = (ox, k, dy) => { // k: 1 = the lower end (opening uphill of it), -1 = the upper end
    p.view(Z, ox, y - HEAD - dy);
    const at = (q, n) => { const s = k * q; return [s * c - n * si, s * si + n * c]; }, box = (a, b, n0, n1) => [at(a, n0), at(b, n0), at(b, n1), at(a, n1)];
    p.cut(box(-12, -3, -11.875, -0.625), null, 0.6); p.line('thin', at(-12, -2.375), at(-3, -2.375)); p.batts(at(-12, -2.6), at(-3.1, -2.6), [9.1 * si, -9.1 * c]);
    for (const q of [-3, -1.5]) p.cut(box(q, q + 1.5, -11.875, -0.625), 'wood', 0.6);
    p.cut(box(-12, 0, -0.625, 0), 'grain', 0.6);
    p.cut(box(-12, 0, -12.625, -11.875), null, 0.4); p.cut(box(-12, 0.5, -13.125, -12.625), 'gypsum', 0.5); p.cut(box(0, 0.5, -12.625, 5.3), 'gypsum', 0.5);
    p.cut(box(-1.5, 0, 0, 5.5), 'wood', 0.8);
    // the skylight: its frame over the curb, its glass
    p.cut([at(-2.5, 3.9), at(-2.2, 3.9), at(-2.2, 5.75), at(0.9, 5.75), at(0.9, 7.1), at(-2.5, 7.1)], null, 0.7); p.cut(box(0.3, 12, 6.2, 6.9), null, 0.5); p.line('thin', at(0.3, 6.55), at(12, 6.55));
    p.line('thin', at(-2.6, 4.5), at(-0.8, 4.5));
    // the membrane, then the metal over it
    const skin = [at(-8, 0.12), at(-1.62, 0.12), at(-1.62, 5.62), at(0, 5.62)]; for (let i = 1; i < 4; i++) p.dashed('thin', skin[i - 1], skin[i], 2.4, 1.4);
    if (k > 0) { p.metal([at(-12, 0.3), at(-3, 0.3)], 0.8); p.metal([at(-7.5, 0.7), at(-1.9, 0.7), at(-1.9, 5.1)], 1); } else { p.metal([at(-11, 0.35), at(-1.9, 0.35), at(-1.9, 5.1)], 1); p.metal([at(-12, 0.8), at(-5, 0.8), at(-5, 0.4)], 0.8); }
    return at;
  };
  const lo = end(x + 50, 1, 42), l = y - HEAD + 1;
  p.text('LOWER END', [x + 6, l - 112], TXT.note, { align: -1, bold: true });
  p.column(x + 114, l - 2, [
    [['LAMINATED LOW-E GLASS, FRAME SCREWED', 'TO THE CURB’S SIDES: VELUX FCM 2246'], lo(0.5, 7)], [['2×6 CURB, 5½″ HIGH, SCREWED TO THE FRAMING.', '22½″ × 46½″ INSIDE, 25½″ × 49½″ OUTSIDE'], lo(-0.5, 3)], [['SELF-STICK MEMBRANE (DASHED): 6″ OUT ON THE', 'ROOF, UP THE CURB AND OVER ITS TOP'], lo(-1.62, 2)],
    [['METAL FLASHING LAPS OVER THE PANELS'], lo(-6, 0.7)], [['DOUBLE 2×12 HEADER'], lo(-2.2, -4)], [['DRYWALL LINES THE OPENING'], lo(0.3, -8)], [['BATTS TIGHT TO THE HEADER', '(R-30)'], lo(-8, -7)]]);
  const hi = end(x + 330, -1, 42);
  p.text('UPPER END', [x + 284, l - 112], TXT.note, { align: -1, bold: true });
  p.column(x + 396, l - 2, [
    [['ROOF PANELS LAP OVER THE FLASHING, THEIR ENDS', 'CLOSED AND SEALED, CLEAR OF THE CURB'], hi(-6, 0.8)], [['METAL PAN FLASHING, UP THE CURB AND', 'FAR ENOUGH UP THE ROOF FOR SNOW'], hi(-3.2, 0.35)], [['MEMBRANE UNDER IT, AND UNDER THE', 'ROOF’S OWN BARRIER'], hi(-7.4, 0.12)],
    [['1¾″ VENT GAP: THE HEADER CLOSES IT IN THIS BAY.', 'LEAVE A WAY ROUND INTO THE NEXT BAYS'], hi(-10, -1.4)], [['DOUBLE 2×12 HEADER AND RAFTERS'], hi(-2.2, -8)], [['ROOFER BENDS THE FLASHING TO SUIT THE SEAMS:', 'THE MAKER’S KITS ARE FOR SHINGLES AND TILES'], hi(-1.9, 2.6)]]);
}
function bedroomWindow(p, P, x, y) { // H
  const Z = 3.6, F2 = P.F2, wall = P.U.walls.find((w) => w.id.startsWith('North wall')), o = wall.openings.find((q) => q.id === 'U1'), s0 = F2 + o.bottom, s1 = s0 + o.height;
  heading(p, 'H', 'UPSTAIRS WINDOW, HEAD AND SILL', x, y, Z);
  const wood = (a, b) => { p.cut(rect(0, a, 0.5, b), 'grain', 0.5); p.cut(rect(0.5, a, 6, b), null, 0.6); p.cut(rect(6, a, 6.5, b), 'gypsum', 0.5); };
  const glass = (a, b) => { for (const u of [1.3, 2.1]) p.line('thin', [u, a], [u, b]); };
  // the head
  place(p, x + 24, y, Z, 0, s1 + 13);
  wood(s1 + 0.25, s1 + 13); p.cut(rect(-0.75, s1 + 1.6, 0, s1 + 13), null, 0.5);
  for (const u of [0.5, 2, 3.5]) p.cut(rect(u, s1 + 0.25, u + 1.5, s1 + 7.5), 'wood', 0.6);
  p.cut(rect(0.5, s1 + 7.5, 6, s1 + 9), 'wood', 0.5); p.batts([0.8, s1 + 9.3], [0.8, s1 + 12.8], [4.8, 0]);
  p.cut(rect(-0.75, s1 - 2.1, 3.6, s1), null, 0.7); glass(s1 - 6, s1 - 2.1); p.metal([[-0.1, s1], [-0.1, s1 + 1.5]], 0.8);
  p.metal([[-0.25, s1 + 3.5], [-0.25, s1 + 0.4], [-1.5, s1 + 0.1], [-1.5, s1 - 0.7]], 1);
  p.cut(rect(3.6, s1 - 0.8, 6.5, s1 - 0.05), 'grain', 0.5); p.cut(rect(6.5, s1 - 0.8, 7.1, s1 + 2.5), 'grain', 0.5);
  const X = x + 74;
  p.column(X, y - HEAD, [
    [['THREE 2×8s OVER THE OPENING'], [4.2, s1 + 5]], [['HOUSE WRAP LAPS DOWN OVER THE HEAD FLASHING'], [-0.25, s1 + 3.2]], [['METAL HEAD FLASHING, OVER THE WINDOW’S TOP'], [-1.4, s1 - 0.2]], [['NAILING FIN: TAPED AT THE TOP AND SIDES'], [-0.1, s1 + 1.1]], [['KOLBE FORGENT WINDOW, ¼″ GAP ROUND IT,', 'LOW-EXPANSION FOAM, SEALED INSIDE'], [3.4, s1 - 1.4]]]);
  // the sill
  p.view(Z, x + 24, y - HEAD - 21.5 * Z - (s0 + 3.6) * Z);
  wood(s0 - 13, s0 - 1.5); p.batts([0.8, s0 - 12.8], [0.8, s0 - 1.8], [4.8, 0]); p.cut(rect(0, s0 - 1.5, 0.5, s0), 'grain', 0.5); p.cut(rect(0.5, s0 - 1.5, 6, s0), 'wood', 0.7); p.cut(rect(6, s0 - 1.5, 6.5, s0), 'gypsum', 0.5);
  p.cut(rect(-0.75, s0 - 13, 0, s0 - 0.9), null, 0.5);
  p.cut([[0, s0], [4.6, s0], [4.6, s0 + 0.45]], null, 0.5); // the bevel
  p.metal([[4.7, s0 + 1.3], [4.7, s0 + 0.55], [-0.12, s0 + 0.12], [-0.12, s0 - 2.4]], 1); // the pan
  p.cut(rect(-0.75, s0 + 0.7, 3.6, s0 + 2.8), null, 0.7); glass(s0 + 2.8, s0 + 3.6); p.metal([[-0.3, s0 + 0.7], [-0.3, s0 - 0.8]], 0.8);
  p.cut(rect(4.9, s0 + 0.15, 7.9, s0 + 0.9), 'grain', 0.6); p.cut(rect(6.5, s0 - 2.6, 7.1, s0 + 0.15), 'grain', 0.5);
  p.column(X, y - HEAD - 21.5 * Z + 3, [
    [['STOOL AND APRON'], [7.4, s0 + 0.5]], [['PAN FLASHING: UP AT THE BACK AND ENDS,', 'DOWN OVER THE WRAP IN FRONT'], [4.7, s0 + 1]], [['BEVEL, SO LEAKS RUN OUT'], [3.4, s0 + 0.25]], [['BOTTOM FIN NOT TAPED: WATER GETS OUT'], [-0.3, s0 - 0.4]], [['J-CHANNEL AND VINYL SIDING'], [-0.4, s0 - 2.4]], [['2×6 SILL ON SHORT STUDS'], [4, s0 - 0.8]], [['BATTS', '(R-21)'], [4, s0 - 7]]], 4.5);
}
// a ¼″ × 4″ flat-head masonry screw, its head flush with the strip's face at u = s
const SCREW = { long: 4, shell: 1.25 };
function masonryScrew(p, s, y) {
  const e = s - SCREW.long, r = 0.125;
  p.cut([[s, y + 0.25], [s - 0.2, y + r], [e + 0.2, y + r], [e, y], [e + 0.2, y - r], [s - 0.2, y - r], [s, y - 0.25]], null, 0.4);
  if (p.s > 3) for (let u = e + 0.3; u < e + 2; u += 0.22) p.line('thin', [u, y - 0.19], [u + 0.1, y + 0.19]);
}
function furring(p, P, x, y) { // J: one strip cut from top to bottom, and the wall seen from the room
  const Z = 4, H = 26, { t } = P, a = t + 2, s = a + 0.75, d = s + 0.5, rows = [5, 21];
  heading(p, 'J', 'FASTENING THE FURRING STRIPS', x, y, Z, { from: 'CUT ON SECTION B, DOWN THROUGH ONE STRIP' });
  place(p, x + 24, y, Z, 0, H);
  // the block: its two face shells with the hollow cells between them, a joint every 8″
  for (const [q, r] of [[0, 0.8], [1.2, 8.8], [9.2, 16.8], [17.2, 24.8], [25.2, H]]) for (const [m, n] of [[0, SCREW.shell], [t - SCREW.shell, t]]) p.cut(rect(m, q, n, r), 'block', 0.6);
  p.cut(rect(t, 0, a, H), 'foam', 0.5); p.cut(rect(a, 0, s, H), 'grain', 0.6); p.cut(rect(s, 0, d, H), 'gypsum', 0.5);
  for (const v of rows) masonryScrew(p, s, v);
  p.cut([[d, 13.2], [d - 0.15, 13.07], [d - 1, 13], [d - 0.15, 12.93], [d, 12.8]], null, 0.4); // a drywall screw
  p.column(x + 84, y - HEAD - 5, [
    [['1×3 STRIP, STRAIGHT UP AND DOWN, OVER THE FOAM', '(R-13 FOAM)'], [a + 0.4, 24.4]], [['¼″ × 4″ FLAT-HEAD MASONRY SCREW, HEAD FLUSH:', '¾″ STRIP + 2″ FOAM + 1¼″ INTO THE BLOCK'], [a + 1, rows[1]]], [['3/16″ HOLE, DRILLED 1½″ INTO THE BLOCK', 'THROUGH STRIP AND FOAM, DUST CLEARED OUT'], [t - 0.7, rows[1] - 0.1]],
    [['1″ DRYWALL SCREW: STOPS SHORT OF THE FOIL'], [d - 0.4, 13]], [['HOLLOW CELL. THE SCREW HOLDS IN THE 1¼″ FACE:', 'SET IT AT MID-BLOCK, CLEAR OF THE JOINTS'], [t - SCREW.shell - 0.8, rows[0] + 1.6]], [['TRY A FEW SCREWS IN THE OLD BLOCK FIRST'], [s - 3.6, rows[0]]]], 6.5);
  p.dims(rows, p.ox - 9, { upright: true, from: p.ox - 2 });
  p.dims([t - SCREW.shell, t, a, s, d], p.oy - 9, { from: p.oy - 2 });
}
function furringFace(p, P, x, y) { // J again
  const W = 40, T = 64, Z = 1.6, at = [4, 20, 36], up = [4, 20, 36, 52];
  heading(p, 'J', 'THE SAME WALL, FROM THE ROOM', x, y, Z, { from: 'LOOKING NORTH AT THE WALL, BEFORE THE DRYWALL' });
  place(p, x + 34, y, Z, 0, T);
  for (let v = 8; v < T; v += 8) p.dashed('light', [0, v], [W, v], 2, 2); // the block's joints, behind the foam
  p.line('thin', [0, 0], [W, 0]); p.line('thin', [0, 48.1], [W, 48.1]);
  for (const u of at) { p.cut(rect(u - 1.25, 0, u + 1.25, T), null, 0.6); for (const v of up) for (const k of [-1, 1]) p.line('thin', [u - 0.7, v - k * 0.7], [u + 0.7, v + k * 0.7]); }
  p.column(x + 114, y - HEAD - 8, [
    [['1×3 STRIPS AT 16″, FLOOR TO CEILING'], [at[2] + 1.25, 60]], [['A SCREW EVERY 16″: EVERY SECOND', 'BLOCK, AT ITS MIDDLE'], [at[2], up[3]]], [['FOAM SEAM, TAPED'], [at[2] + 3, 48.1]], [['BLOCK JOINTS BEHIND THE FOAM (DASHED)'], [at[2] + 3, 32]], [['LOWEST SCREW ABOUT 4″ ABOVE THE SLAB'], [at[2], up[0]]], [['MORE STRIPS ROUND EACH WINDOW AND DOOR'], [at[2] + 1.25, 1.5]]], 10);
  p.dims(up, p.ox - 9, { upright: true, from: p.ox - 2 }); p.dims(at, p.oy - 9, { from: p.oy - 2 });
}
function porchAtWall(p, P, x, y) { // K (outside on the right)
  const Z = 2.5, { D, BT, JB, JT, F2, CH, t } = P, q = porchParts(P.cfg), h = q.y, top = 146, end = D + 34, ph = h(D);
  heading(p, 'K', 'PORCH ROOF AT THE WALL', x, y, Z);
  place(p, x + 40, y, Z, D - 12, top);
  flat(p, D, -1, 0, t, 88, BT, 'block', 0.7); flat(p, D, -1, t, t + 2, 88, CH, 'foam'); flat(p, D, -1, t + 2, t + 2.75, 88, CH, null); flat(p, D, -1, t + 2.75, t + 3.25, 88, CH, 'gypsum');
  flat(p, D, -1, 0, 7.25, BT, JB, null, 0.6); for (const v of [BT, JB - 3, JB - 1.5]) flat(p, D, -1, 0, 7.25, v, v + 1.5, 'wood');
  flat(p, D, -1, 1.5, 12, JB, JT, 'grain', 0.6); flat(p, D, -1, 0, 1.5, JB, JT, 'wood', 0.6); flat(p, D, -1, 0, 12, JT, JT + 0.75, null); flat(p, D, -1, 6.5, 12, JT + 0.75, F2, 'grain', 0.4);
  flat(p, D, -1, 0, 0.5, JT + 0.75, top, 'grain'); flat(p, D, -1, 0.5, 6, JT + 0.75, top, null); flat(p, D, -1, 6, 6.5, F2, top, 'gypsum'); flat(p, D, -1, 0.5, 6, JT + 0.75, JT + 2.25, 'wood'); p.batts([D - 5.8, JT + 2.6], [D - 5.8, top - 0.3], [5.1, 0]);
  p.cut(rect(D, ph + 1.8, D + 0.75, top), null, 0.5);
  // the porch: ledger, rafters, deck and metal; ceiling joists and boards
  const band = (a, b, m, n) => [[a, h(a) - m], [b, h(b) - m], [b, h(b) - n], [a, h(a) - n]];
  p.cut(band(D + 1.5, end, 1, 8.5), 'none', 0.6); p.cut(rect(D, ph - 10.4, D + 1.5, ph - 1), 'wood', 0.7); p.cut(band(D, end, 0.3, 1), 'grain', 0.5);
  p.cut(rect(D + 1.5, q.pb + 0.75, end, q.pb + 6.25), 'none', 0.6); p.cut(rect(D, q.pb + 0.75, D + 1.5, q.pb + 6.25), 'wood', 0.6); p.cut(rect(D, q.pb, end, q.pb + 0.75), 'grain', 0.5);
  for (const v of [ph - 3, ph - 8]) { p.metal([[D + 1.9, v], [D - 3.6, v]], 0.9); p.metal([[D + 1.7, v - 0.6], [D + 1.7, v + 0.6]], 1); } p.metal([[D + 1.9, q.pb + 3.5], [D - 3.6, q.pb + 3.5]], 0.9);
  p.metal([[D, h(D) - 0.1], [end, h(end) - 0.1]], 0.9); p.metal([[D + 0.1, ph + 6.5], [D + 0.1, ph + 0.5], [D + 6, h(D + 6) + 0.5]], 1.1);
  p.dashed('thin', [D + 0.3, top], [D + 0.3, ph + 4], 2.4, 1.4);
  p.column(x + 162, y - HEAD + 4, [
    [['HOUSE WRAP (DASHED) LAPS OVER THE FLASHING'], [D + 0.3, top - 3]], [['SIDING STOPS ABOUT 1½″ ABOVE THE ROOF'], [D + 0.7, ph + 2.2]], [['WALL FLASHING: 6″ UP THE WALL, 6″ OUT'], [D + 5, h(D + 5) + 0.5]], [['STANDING-SEAM METAL ON ICE AND WATER', 'BARRIER AND ⅝″ PLYWOOD'], [D + 16, h(D + 16) - 0.1]], [['2×8 RAFTERS ON HANGERS'], [D + 20, h(D + 20) - 5]],
    [['2×10 LEDGER SCREWED TO THE STUDS AND RIM,', 'BY ENGINEER'], [D + 0.8, ph - 5]], [['PINE BOARDS ON 2×6 CEILING JOISTS'], [D + 24, q.pb + 0.4]], [['LOWER LEDGER INTO THE SHORT WALL'], [D + 0.8, q.pb + 2]]], 7);
  p.dims([q.pb, ph], p.ox + (D - 12) * Z - 12, { upright: true, from: p.ox + (D - 12) * Z - 4 });
}
function porchEdge(p, P, x, y) { // L
  const Z = 2.5, q = porchParts(P.cfg), h = q.y, a = q.po - 20, { pz, pb, bc, po, beam, post } = q, foot = 82;
  heading(p, 'L', 'PORCH BEAM, POST AND ROOF EDGE', x, y, Z);
  place(p, x + 16, y, Z, a, h(a) + 1);
  p.cut([[a, h(a) - 1], [pz - 1.5, h(pz - 1.5) - 1], [pz - 1.5, pb + 0.75], [pz - 5, pb + 0.75], [a, h(a) - 8.5]], 'none', 0.6);
  p.cut([[a, h(a) - 0.3], [pz, h(pz) - 0.3], [pz, h(pz) - 1], [a, h(a) - 1]], 'grain', 0.5); p.metal([[a, h(a) - 0.1], [pz + 0.8, h(pz + 0.8) - 0.1], [pz + 0.8, h(pz) - 2.2]], 1);
  p.cut(rect(pz - 1.5, pb, pz, h(pz) - 1), 'wood', 0.6); p.cut(rect(a, pb, bc - 2.6, pb + 0.75), 'grain', 0.5); p.cut(rect(bc + 2.6, pb, pz - 1.5, pb + 0.75), 'grain', 0.5);
  p.cut(rect(po - post, foot, po, beam[0]), null, 0.8); for (const u of [2, 4, 5.6]) p.line('light', [po - post + u, foot], [po - post + u, beam[0]]);
  p.cut(rect(bc - 2.6, beam[0], bc + 2.6, beam[1]), 'wood', 0.9);
  for (const u of [bc - 3, bc + 3]) p.metal([[u, beam[0] - 4], [u, beam[0] + 5]], 1.2); // the post cap
  p.metal([[bc + 2.9, beam[1] - 2.5], [bc + 2.9, beam[1] + 4.5]], 0.8);
  p.column(x + 164, y - HEAD - 2, [
    [['2×8 RAFTERS RUN 2′-0″ PAST THE POSTS'], [pz - 12, h(pz - 12) - 4]], [['EDGE TRIM LAPS OVER THE FASCIA, NO GUTTER'], [pz + 0.8, h(pz) - 1.6]], [['2×8 FASCIA'], [pz - 0.7, pb + 3]], [['PINE BOARDS'], [pz - 8, pb + 0.4]], [['HURRICANE TIE AT EVERY RAFTER'], [bc + 2.9, beam[1] + 2]],
    [['GLULAM BEAM, SIZE BY ENGINEER. AT 11⅞″ IT', 'SHOWS ABOUT 5″ BELOW THE CEILING'], [bc + 1, beam[0] + 2.5]], [['STEEL POST CAP, BOLTED'], [bc + 3, beam[0] - 3]], [['8×8 CEDAR POST'], [po - 1, foot + 3]]], 6);
  const b = p.oy + foot * Z; p.dims([po - post, po, pz], b - 8, { from: b - 2 });
}
function porchPost(p, P, x, y) { // M
  const Z = 2.5, q = porchParts(P.cfg), { po, post, bc, base } = q, a = po - 27, e = po + 17, low = -36;
  heading(p, 'M', 'PORCH POST AT THE GROUND', x, y, Z);
  place(p, x + 24, y, Z, a, 14);
  const g0 = P.G; p.line('thin', [q.floor, g0], [e, g0]); p.hatch(rect(q.floor, g0 - 4, e, g0), 60, 4);
  p.cut(rect(a, base - 6.5, q.floor, base - 1.6), null, 0.5); for (let u = a + 1.5; u < q.floor - 0.5; u += 2.4) for (const v of [0, 1, 2]) pipe(p, u + (v % 2) * 1.1, base - 2.9 - v * 1.35, 0.9);
  p.cut(rect(bc - 8, low, bc + 8, base - 1.6), 'concrete', 0.8);
  for (const u of [bc - 5, bc + 5]) p.metal([[u, low], [u, base - 5]], 0.9);
  for (const [m, n] of [[a, bc - 4.6], [bc + 4.6, q.floor]]) p.cut(rect(m, base - 1.6, n, base), 'gypsum', 0.6);
  p.cut(rect(bc - 3.75, base - 1.6, bc + 3.75, base), null, 0.4); p.metal([[bc, base - 1], [bc, base - 9], [bc + 1.6, base - 9]], 1); // the anchor bolt, in the standoff
  p.cut(rect(po - post, base + 0.4, po, 14), null, 0.8); for (const u of [2, 4, 5.6]) p.line('light', [po - post + u, base + 0.4], [po - post + u, 14]);
  p.metal([[po - post, base + 0.2], [po, base + 0.2]], 1.4); for (const u of [po - post - 0.1, po + 0.1]) p.metal([[u, base + 0.2], [u, base + 5]], 1.2);
  p.column(x + 146, y - HEAD - 2, [
    [['8×8 CEDAR POST'], [po - 1, 11]], [['STEEL BASE HOLDS THE POST 1″ OFF THE', 'CONCRETE, SO ITS END STAYS DRY'], [po + 0.1, base + 3]], [['STONE PAVERS, FALLING AWAY FROM THE HOUSE'], [bc + 6, base - 0.8]], [['GROUND'], [q.floor + 3, g0]], [['CRUSHED STONE, COMPACTED'], [bc - 10, base - 5]], [['ANCHOR BOLT'], [bc + 1.5, base - 9]], [['16″ CONCRETE FOOTING, DOWN TO BELOW', 'FROST: DEPTH AND SIZE BY ENGINEER'], [bc + 7, -24]], [['KEEP CLEAR OF THE SEWER AT 20′-0″'], [bc + 7, -33]]], 6);
  const b = p.oy + low * Z; p.dims([bc - 8, bc + 8], b - 8, { from: b - 2 });
}

// ---------- Details 2: cut on Section A ----------
function kitchenWindow(p, P, x, y) { // N (drawn with the outside on the left)
  const Z = 3.1, { t, BT, CH, JB } = P, a = t + 2, s = a + 0.75, d = s + 0.5, o = P.cfg.walls.find((w) => w.id === 'East wall').openings[0], s0 = o.bottom, s1 = s0 + o.height;
  heading(p, 'N', 'WINDOW IN THE BLOCK, HEAD AND SILL', x, y, Z);
  const glass = (m, n) => { for (const u of [2.4, 3.2]) p.line('thin', [u, m], [u, n]); };
  place(p, x + 30, y, Z, 0, s1 + 16);
  p.cut(rect(0, s1 + 0.4, t, BT), 'block', 0.7); p.cut(rect(0, BT, 7.25, s1 + 16), null, 0.5); p.cut(rect(0, BT, 7.25, BT + 1.5), 'wood', 0.5); p.batts([0.3, BT + 1.8], [0.3, s1 + 15.8], [6.6, 0]); p.cut(rect(-0.75, BT - 0.5, 0, s1 + 16), null, 0.4);
  p.metal([[0, s1 + 0.2], [t, s1 + 0.2]], 1.8); p.metal([[t / 2, s1 + 0.2], [t / 2, BT - 1.5]], 1.4);
  p.cut(rect(0.375, s1 - 1.5, t, s1), 'wood', 0.7); p.cut(rect(1, s1 - 3.85, 5, s1 - 1.75), null, 0.7); glass(s1 - 7, s1 - 3.85);
  p.metal([[0.2, s1 - 0.1], [0.2, s1 - 1.55], [-0.9, s1 - 1.8], [-0.9, s1 - 2.5]], 1);
  p.cut(rect(t, s1 - 1.5, a, s1 + 16), 'foam', 0.5); p.cut(rect(a, s1 - 1.5, s, s1 + 16), 'grain', 0.5); p.cut(rect(s, s1 - 1.5, d, s1 + 16), 'gypsum', 0.5);
  p.cut(rect(5, s1 - 2.4, d, s1 - 1.65), 'grain', 0.5); p.cut(rect(d, s1 - 2.4, d + 0.6, s1 + 1), 'grain', 0.5);
  const X = x + 94;
  p.column(X, y - HEAD + 1, [
    [['TOP COURSE OF BLOCK, GROUTED'], [t - 1, s1 + 5]], [['STEEL LINTEL, SIZED BY ENGINEER', '(16′ OPENING)'], [t - 0.4, s1 + 0.2]], [['TREATED 2×8 FRAME, SCREWED TO THE BLOCK'], [6, s1 - 0.8]], [['METAL HEAD FLASHING, SEALED TO THE BLOCK'], [-0.8, s1 - 2.1]], [['KOLBE FORGENT WINDOW, ¼″ GAP ROUND IT,', 'LOW-EXPANSION FOAM, SEALED INSIDE'], [4.6, s1 - 2.8]], [['WOOD JAMB OVER THE FOAM’S EDGE'], [9, s1 - 2]]], 4.5);
  p.view(Z, x + 30, y - HEAD - 26 * Z - (s0 + 6) * Z);
  p.cut(rect(0, s0 - 14, t, s0), 'block', 0.7); p.line('thin', [0, s0 - 4], [t, s0 - 4]); p.line('thin', [0, s0 - 12], [t, s0 - 12]);
  p.cut(rect(0.375, s0, t, s0 + 1.5), 'wood', 0.7); p.cut([[0.375, s0 + 1.5], [5.6, s0 + 1.5], [5.6, s0 + 2]], null, 0.5);
  p.metal([[5.7, s0 + 2.8], [5.7, s0 + 2.1], [-0.9, s0 + 1.5], [-0.9, s0 - 1.2], [-1.4, s0 - 1.7]], 1.1);
  p.cut(rect(1, s0 + 2.2, 5, s0 + 4.3), null, 0.7); glass(s0 + 4.3, s0 + 6);
  p.cut(rect(t, s0 - 14, a, s0 + 1.5), 'foam', 0.5); p.cut(rect(a, s0 - 14, s, s0 + 1.5), 'grain', 0.5); p.cut(rect(s, s0 - 14, d, s0 + 1.5), 'gypsum', 0.5);
  p.cut(rect(5.9, s0 + 1.5, d + 1.4, s0 + 2.25), 'grain', 0.6); p.cut(rect(d, s0 - 1.2, d + 0.6, s0 + 1.5), 'grain', 0.5);
  p.column(X, y - HEAD - 26 * Z + 1, [
    [['STOOL AND APRON'], [d + 0.6, s0 + 1.9]], [['METAL SILL PAN: UP AT THE BACK AND ENDS,', 'OUT OVER THE BLOCK WITH A DRIP'], [5.7, s0 + 2.5]], [['BEVEL, SO LEAKS RUN OUT'], [4.8, s0 + 1.7]], [['TREATED 2×8 ON SEALANT'], [6.6, s0 + 0.7]], [['EXISTING BLOCK, OPEN CELLS FILLED'], [t - 1, s0 - 6]], [['FOAM, STRIP ALONG THE SILL, DRYWALL', '(R-13 FOAM)'], [t + 1, s0 - 8]]], 4.5);
  const b = p.oy + (s0 - 14) * Z; p.dims([0, t, d], b - 7, { from: b - 2 });
  p.view(1, 0, 0); p.text('OTHER FIRST-FLOOR WINDOWS THE SAME. MEASURE THE OPENINGS BEFORE ORDERING:', [x + 4, b - 36], TXT.note, { align: -1, bold: true }); p.text('THE WINDOW IS ABOUT 3½″ SMALLER THAN THE BLOCK OPENING, EACH WAY.', [x + 4, b - 42.5], TXT.note, { align: -1, bold: true });
}
// The patio over the rooms below: subfloor, a layer that falls away from the house, membrane,
// pavers on pedestals. Its surface ends up 3¾″ over the floor indoors, so the door is up a step
// (rooms/building12.js raises both in the model).
const FALL = 0.25 / 12, PAVER = 0.75;
export const patio = (P) => { const pw = P.U.walls.find((w) => w.id === 'Patio wall'), sub = P.JT + 0.75, bed = (u) => sub + 0.25 + (u - 6.5) * FALL; return { pw, sub, bed, top: bed(pw.x0) + 0.5 + PAVER }; };
function patioFloor(p, P, a, b, { sub, bed, top }) {
  for (let u = P.F.x0 + 0.75; u < b + 12; u += P.F.spacing) { if (u - 0.75 > a && u + 0.75 < b) p.cut(rect(u - 0.75, P.JB, u + 0.75, P.JT), 'wood', 0.5); const m = Math.max(a, u + 1), n = Math.min(b, u + 11); if (n - m > 3) p.batts([m, P.JB + 0.3], [n, P.JB + 0.3], [0, 10]); }
  p.cut([[a, sub], [b, sub], [b, bed(b)], [a, bed(a)]], 'grain', 0.4);
  for (let u = a + 3; u < b; u += 9) p.cut(rect(u - 1.4, bed(u), u + 1.4, top - PAVER), null, 0.4);
  p.cut(rect(a + 0.3, top - PAVER, b - 0.3, top), 'gypsum', 0.6);
}
function patioEdge(p, P, x, y) { // P
  const Z = 3, { BT, JB, JT, CH, t } = P, q = patio(P), high = 144, R = 30;
  heading(p, 'P', 'PATIO FLOOR AT THE SCREEN WALL', x, y, Z);
  place(p, x + 36, y, Z, 0, high);
  p.cut(rect(0, 100, 7.25, JB), null, 0.6); for (const v of [JB - 3, JB - 1.5]) p.cut(rect(0, v, 7.25, v + 1.5), 'wood', 0.5); p.batts([0.3, 100.2], [0.3, JB - 3.2], [6.6, 0]); p.cut(rect(t, 100, t + 2, CH), 'foam', 0.4); p.cut(rect(t + 2, 100, t + 2.75, CH), null, 0.4); p.cut(rect(t + 2.75, 100, t + 3.25, CH), 'gypsum', 0.4);
  p.cut(rect(0, JB, R, JT), null, 0.6); p.cut(rect(0, JB, 1.5, JT), 'wood', 0.5); p.cut(rect(t + 3.25, CH, R, JB), 'gypsum', 0.4); p.cut(rect(0, JT, R, q.sub), null, 0.6);
  p.cut(rect(0, q.sub, 0.5, high), 'grain', 0.5); p.cut(rect(0.5, q.sub, 6, high), null, 0.5); p.cut(rect(6, q.sub, 6.5, high), 'grain', 0.5); p.cut(rect(0.5, q.sub, 6, q.sub + 1.5), 'wood', 0.5); p.cut(rect(-0.75, 100, 0, high), null, 0.4); p.cut(rect(6.5, q.top + 1.5, 7.25, high), null, 0.4);
  patioFloor(p, P, 6.5, R, q);
  p.metal([[6.65, q.top + 5.5], [6.65, q.bed(6.5) + 0.15], [R, q.bed(R) + 0.15]], 1.2);
  p.cut([[-3, q.sub + 0.2], [6.6, q.sub + 0.45], [6.6, q.sub + 2.6], [-3, q.sub + 2.35]], null, 0.7);
  p.column(x + 146, y - HEAD - 2, [
    [['SCREENS ABOVE, ON A 40″ WALL: 36″ OVER', 'THE PAVERS. VINYL SIDING BOTH SIDES'], [7, high - 4]], [['MEMBRANE TURNED UP THE WALL BEHIND THE', 'SIDING, ABOVE THE PAVERS'], [6.7, q.top + 4.5]], [['PORCELAIN PAVERS ON PEDESTALS'], [16, q.top - 0.3]], [['WATERPROOF MEMBRANE'], [20.5, q.bed(20.5) + 0.15]], [['TAPERED LAYER, FALLS ¼″ A FOOT TO THIS WALL'], [23, q.sub + 0.3]], [['DRAIN THROUGH THE WALL WITH A SPOUT, OR A', 'FLOOR DRAIN. TEST BY FLOODING'], [4.5, q.sub + 1.4]], [['¾″ SUBFLOOR ON 2×12 JOISTS'], [26, JT + 0.4]], [['BATTS OVER THE ROOM BELOW', '(R-38)'], [15, JB + 4]]], 5);
  const b = p.oy + 100 * Z; p.dims([q.sub, q.top], p.ox - 20, { upright: true, from: p.ox - 12 }); p.dims([0, 6.5], b - 8, { from: b - 2 });
}
function patioWall(p, P, x, y) { // Q
  const Z = 3, { JB, JT, F2, CH } = P, q = patio(P), { x0, x1 } = q.pw, high = 144, a = x0 - 17, e = x1 + 13;
  heading(p, 'Q', 'PATIO FLOOR AT THE HOUSE', x, y, Z);
  place(p, x + 24, y, Z, a, high);
  p.cut(rect(a, JB, e, JT), null, 0.6); p.cut(rect(a, CH, e, JB), 'gypsum', 0.4); p.cut(rect(a, JT, e, q.sub), null, 0.6); p.cut(rect(x1, q.sub, e, F2), 'grain', 0.5);
  for (let u = P.F.x0 + 0.75; u < e; u += P.F.spacing) if (u - 0.75 > x0) p.cut(rect(u - 0.75, JB, u + 0.75, JT), 'wood', 0.5);
  p.cut(rect(x0, q.sub, x0 + 0.5, high), 'grain', 0.5); p.cut(rect(x0 + 0.5, q.sub, x1 - 0.5, high), null, 0.5); p.cut(rect(x0 + 0.5, q.sub, x1 - 0.5, q.sub + 1.5), 'wood', 0.5); p.batts([x0 + 0.7, q.sub + 1.8], [x0 + 0.7, high - 0.2], [5.1, 0]); p.cut(rect(x1 - 0.5, F2, x1, high), 'gypsum', 0.5); p.cut(rect(x0 - 0.75, q.top + 1.5, x0, high), null, 0.4);
  patioFloor(p, P, a, x0, q);
  p.metal([[a, q.bed(a) + 0.15], [x0 - 0.15, q.bed(x0) + 0.15], [x0 - 0.15, q.top + 6]], 1.2); p.dashed('thin', [x0 - 0.35, high], [x0 - 0.35, q.top + 4], 2.4, 1.4);
  p.column(x + 164, y - HEAD - 2, [
    [['2×6 WALL WITH BATTS', '(R-21)'], [x0 + 4, high - 5]], [['HOUSE WRAP (DASHED) OVER THE MEMBRANE'], [x0 - 0.35, high - 8]], [['MEMBRANE 6″ UP THE WALL'], [x0 - 0.15, q.top + 5]], [['PAVERS, ABOUT 4″ ABOVE THE FLOOR INSIDE'], [x0 - 4, q.top - 0.3]], [['SO THE GLASS DOOR’S SILL SITS HIGHER TOO:', 'A 5″ STEP, SEE W'], [x1 + 3, F2]], [['TAPERED LAYER AT ITS THICKEST, 3″'], [x0 - 2, q.sub + 1.6]], [['BATTS UNDER THE PATIO ONLY', '(R-38)'], [x0 - 3, JB + 4]]], 6.5);
  p.dims([F2, q.top], p.ox + e * Z + 7, { upright: true, from: p.ox + e * Z + 2, side: 1 }); p.dims([q.sub, q.bed(x0)], p.ox + a * Z - 9, { upright: true, from: p.ox + a * Z - 2 });
  const b = p.oy + CH * Z; p.dims([x0, x1], b - 8, { from: b - 2 });
}
function patioDoor(p, P, x, y) { // W
  const Z = 3.2, { JB, JT, F2, CH } = P, q = patio(P), { x0, x1 } = q.pw, a = x0 - 17, e = x1 + 13, c = q.sub + 4.5, sill = c + 1.25, high = F2 + 27;
  heading(p, 'W', 'PATIO DOOR, UP A STEP', x, y, Z, { from: 'CUT AT THE DOOR, 2ND FLOOR PLAN', back: 'plan2' });
  place(p, x + 30, y, Z, a, high);
  p.cut(rect(a, JB, e, JT), null, 0.6); p.cut(rect(a, CH, e, JB), 'gypsum', 0.4); p.cut(rect(a, JT, e, q.sub), null, 0.6); p.cut(rect(x1, q.sub, e, F2), 'grain', 0.5);
  for (let u = P.F.x0 + 0.75; u < e; u += P.F.spacing) if (u - 0.75 > x0) p.cut(rect(u - 0.75, JB, u + 0.75, JT), 'wood', 0.5);
  for (let i = 0; i < 3; i++) p.cut(rect(x0 + 0.5, q.sub + i * 1.5, x1 - 0.5, q.sub + (i + 1) * 1.5), 'wood', 0.7);
  p.cut(rect(x0, q.sub, x0 + 0.5, c), 'grain', 0.5); p.cut(rect(x1 - 0.5, F2, x1 + 0.25, c), 'grain', 0.5);
  patioFloor(p, P, a, x0, q);
  p.metal([[a, q.bed(a) + 0.15], [x0 - 0.15, q.bed(x0) + 0.15], [x0 - 0.15, c + 0.12], [x0 + 3, c + 0.12]], 1.2); // the membrane, up and over the curb
  p.metal([[x1 - 0.8, c + 0.9], [x1 - 0.8, c + 0.3], [x0 - 0.4, c + 0.25], [x0 - 0.4, c - 0.7]], 0.9); // the pan
  p.cut([[x0 - 0.9, c + 0.4], [x1 + 0.6, c + 0.4], [x1 + 0.6, sill], [x0 + 2.6, sill], [x0 - 0.9, sill - 0.5]], null, 0.8);
  // the door: its bottom rail and the glass over it, swinging out
  p.cut(rect(x0 + 0.3, sill + 0.25, x0 + 2.05, sill + 9), 'wood', 0.8); p.cut(rect(x0 + 0.3, sill + 9, x0 + 2.05, high), null, 0.5); for (const u of [0.8, 1.5]) p.line('thin', [x0 + u, sill + 9], [x0 + u, high]);
  p.column(x + 172, y - HEAD - 4, [
    [['GLASS DOOR, SWINGS OUT OVER THE PAVERS'], [x0 + 1.2, high - 5]], [['SILL ON SEALANT, HELD DOWN FROM INSIDE', 'THE PAN: NO SCREWS THROUGH THE FRONT'], [x1 - 1.5, sill - 0.4]], [['METAL PAN: UP AT THE BACK AND ENDS, OUT', 'OVER THE MEMBRANE'], [x1 - 0.8, c + 0.7]], [['THREE 2×6s LAID FLAT'], [x1 - 2, c - 2]], [['WOOD RISER INSIDE, STEP 5″'], [x1 + 0.2, F2 + 2]], [['MEMBRANE UP AND OVER THE CURB, ITS CORNERS', 'SEALED WITH MADE-UP PIECES'], [x0 - 0.15, c - 0.5]], [['PAVERS, OPEN JOINTS: WATER DRAINS UNDER THEM'], [x0 - 6, q.top - 0.3]]], 6);
  p.dims([F2, sill], p.ox + e * Z + 7, { upright: true, from: p.ox + e * Z + 2, side: 1 }); p.dims([q.sub, q.top, sill], p.ox + a * Z - 9, { upright: true, from: p.ox + a * Z - 2 });
}
function rake(p, P, x, y) { // R, square to the roof: its surface at 0
  const Z = 3, K = P.R.rake, d = P.R.rafterDepth, low = -d - 0.7, e = 21, wall = low - 4 - 14;
  heading(p, 'R', 'GABLE OVERHANG', x, y, Z, { from: 'CUT ON SECTION A, SQUARE TO THE SLOPE' });
  place(p, x + 26, y, Z, -K, 2);
  p.cut(rect(0, wall, 0.5, low - 3.5), 'grain', 0.5); p.cut(rect(0.5, wall, 6, low - 5), null, 0.5); p.batts([0.7, wall + 0.2], [0.7, low - 5.2], [5.1, 0]); p.cut(rect(0.5, low - 5, 6, low - 3.5), 'wood', 0.6); p.cut(rect(6, wall, 6.5, low - 0.8), 'gypsum', 0.5);
  p.cut(rect(0.5, low - 3.5, 2, -4.2), 'wood', 0.7); p.cut(rect(0, low - 3.5, 0.5, -4.2), 'grain', 0.5);
  p.batts([2.4, -4.6], [15, -4.6], [0, low + 5]);
  for (const u of [15.25, -K + 0.75]) p.cut(rect(u, u < 0 ? -9 : low, u + 1.5, -0.7), 'wood', 0.7);
  p.cut(rect(-K + 2.25, -4.2, 15.25, -0.7), 'grain', 0.7); p.cut(rect(-K, -0.7, e, 0), 'grain', 0.6);
  p.batts([17, -2.6], [e, -2.6], [0, low + 3]); p.line('thin', [16.75, -2.45], [e, -2.45]);
  p.cut(rect(6.5, low - 0.75, e, low), null, 0.4); p.cut(rect(6.5, low - 1.25, e, low - 0.75), 'gypsum', 0.5);
  p.cut(rect(-K, -9.8, -K + 0.75, -0.1), null, 0.6); p.cut(rect(-K + 0.75, -9.5, 0, -9), 'grain', 0.5); p.cut(rect(-0.75, wall, 0, -9.5), null, 0.4);
  p.metal([[-K - 0.6, -2.4], [-K - 0.6, 0.2], [e, 0.2]], 1.1);
  p.column(x + 152, y - HEAD + 2, [
    [['STANDING-SEAM METAL AND EDGE TRIM'], [14, 0.2]], [['⅝″ PLYWOOD'], [11, -0.35]], [['LADDER: 2×4s ON EDGE AT 24″'], [9, -2.4]], [['FIRST RAFTER INSIDE, 2×12'], [16, -9]], [['BATTS UNDER THE LADDER', '(R-30)'], [9, -8]], [['GABLE RAFTER SET 3½″ LOWER, SO THE', 'LADDER CROSSES OVER IT'], [1.3, -11]], [['OUTSIDE RAFTER AND FASCIA BOARD'], [-K + 1.6, -7.5]], [['CEDAR SOFFIT'], [-6, -9.3]], [['2×6 GABLE WALL, SEE U'], [4, wall + 4]]], 6);
  const b = p.oy + wall * Z; p.dims([-K, 0], b + 10, { from: b + 24 }); p.dims([0, 6.5], b - 8, { from: b - 2 });
}
function trench(p, P, x, y) { // S
  const Z = 2.8, { slab } = P, box = P.cfg.slabWork.trenches.find((q) => q.id === 'Bath 1 trench').box, [, m, , n] = box, a = m - 9, e = n + 9, low = P.cfg.slabWork.bottom, c = (m + n) / 2, py = -11.4;
  heading(p, 'S', 'NEW DRAIN UNDER THE SLAB', x, y, Z, { from: 'CUT ACROSS THE TRENCH IN BATH 1' });
  place(p, x + 8, y, Z, a, 2);
  p.hatch(rect(a, low - 3, m, slab - 4), 60, 8); p.hatch(rect(n, low - 3, e, slab - 4), 60, 8); p.hatch(rect(m, low - 3, n, low), 60, 8);
  p.cut(rect(m, low, n, slab - 4), null, 0.6); for (let v = low + 0.7, i = 0; v < slab - 4.6; v += 1.5, i++) for (let u = m + 0.9 + (i % 2) * 0.8; u < n - 0.5; u += 1.7) if (Math.hypot(u - c, v - py) > 2.6) pipe(p, u, v, 0.9);
  for (const [q, r] of [[a, m], [n, e]]) p.cut(rect(q, slab - 4, r, slab), 'concrete', 0.7);
  p.cut(rect(m, slab - 4, n, slab), 'gypsum', 0.8); p.cut(rect(a, slab, e, 0), 'grain', 0.5);
  p.metal([[m - 5, slab - 2], [n + 5, slab - 2]], 1.3); p.metal([[m - 6, slab - 4.15], [n + 6, slab - 4.15]], 0.9);
  pipe(p, c, py, 3.5);
  p.column(x + 136, y - HEAD + 2, [
    [['PLANK FLOOR'], [e - 4, -0.5]], [['EXISTING 4″ SLAB, SAWN EDGES'], [n + 4, slab - 1.2]], [['REBAR EPOXIED INTO BOTH SIDES'], [n + 2, slab - 2]], [['NEW CONCRETE, 4″'], [n - 3, slab - 3]], [['VAPOR BARRIER, LAPPED AND TAPED'], [n + 3, slab - 4.15]], [['GRAVEL ROUND AND OVER THE PIPE, COMPACTED'], [n - 2, -9]], [['3″ PVC DRAIN, FALLS ¼″ A FOOT.', 'TEST IT BEFORE COVERING'], [c + 1.7, py]], [['UNDISTURBED GROUND'], [n + 5, -17]]], 6);
  const b = p.oy + (low - 3) * Z; p.dims([m, n], b - 8, { from: b - 2 });
}
// bath 2's 3″ drain where it goes through a joist, seen along the pipe
function joistHole(p, P, x, y) { // X
  const Z = 3.6, { JB, JT, F2, CH } = P, run = P.cfg.plumbing.find((q) => q.id === 'Bath 2 main').path, a = -15, e = 15, hole = 3.625, k = run.findIndex((q) => q[0] < 160), A = run[k - 1], B = run[k];
  const c = A[1] + ((B[1] - A[1]) * (A[0] - (P.F.x0 + 0.75 + 9 * P.F.spacing))) / (A[0] - B[0]); // at the last joist, the lowest hole
  heading(p, 'X', 'DRAIN THROUGH A JOIST', x, y, Z, { from: 'CUT ON SECTION A, LOOKING ALONG THE PIPE' });
  place(p, x + 40, y, Z, a, F2 + 2);
  p.cut(rect(a, JB, e, JT), null, 0.9); for (const q of [2.6, 9.4]) p.line('thin', [a, JB + q], [e, JB + q]);
  p.cut(rect(a, JT, e, F2 - 0.75), 'grain', 0.6); p.cut(rect(a, F2 - 0.75, e, F2), null, 0.5); p.cut(rect(a, CH, e, JB), 'gypsum', 0.5);
  const ring = (r) => Array.from({ length: 41 }, (_, i) => [r * Math.cos((i * Math.PI) / 20), c + r * Math.sin((i * Math.PI) / 20)]);
  p.cut(ring(hole / 2), null, 0.9); pipe(p, 0, c, 3.5);
  p.column(x + 172, y - HEAD - 2, [
    [['¾″ SUBFLOOR AND FLOOR'], [e - 3, F2 - 1]], [['2×12 JOIST, SOLID LUMBER'], [e - 4, JT - 2]], [['HOLE 3⅝″. 3¾″ IS THE MOST ALLOWED,', 'A THIRD OF THE JOIST’S DEPTH'], [1.35, c + 1.2]], [['3″ PVC, 3½″ ACROSS. FALLS 3⁄16″ A FOOT:', 'ASK THE INSPECTOR'], [1.3, c - 1]], [['CEILING'], [e - 3, CH + 0.3]]], 9);
  p.dims([JB, c - hole / 2, c + hole / 2, JT], p.ox + a * Z - 10, { upright: true, from: p.ox + a * Z - 2 });
  p.view(1, 0, 0);
  ['FIVE JOISTS, ALL DRILLED THIS WAY: THE LOWEST HOLE IS SHOWN. KEEP 2″ OR MORE', 'OF WOOD ABOVE AND BELOW EACH HOLE AND BETWEEN HOLES. NO NOTCHES.', 'DRILL BEFORE THE JOISTS GO UP, AND THREAD THE PIPE AS THEY ARE SET.'].forEach((s, i) => p.text(s, [x + 6, y - HEAD - 84 - i * 6.5], TXT.note, { align: -1 }));
}
// the end of bath 1's east wall, from above: 2×6s round bath 2's stack
function stackWall(p, P, x, y) { // Y
  const Z = 2.7, w = P.cfg.walls.find((q) => q.id === 'Bath 1 east wall'), f = P.cfg.fixtures.find((q) => q.id === 'Bath 1 east wall, thick end'), s = last(P.cfg.plumbing.find((q) => q.id === 'Bath 2 main').path), IN = P.D - P.t, L = P.L, v = (z) => -z; // up the sheet is north
  const a = w.x0, b = w.x1, c = b + f.width, fin = f.z + f.depth, west = a - 13, east = c + 13, top = 203, R = (x0, z0, x1, z1) => rect(x0, v(z1), x1, v(z0));
  heading(p, 'Y', 'BATH 1 WALL, ITS THICK END', x, y, Z, { from: 'FROM ABOVE. 1ST FLOOR PLAN', back: 'plan' });
  place(p, x + 24, y, Z, west, v(top));
  p.cut(R(west, IN, east, P.D), 'block'); p.cut(R(west, IN - 2, east, IN), 'foam', 0.5);
  for (const [q, r] of [[west, a], [c, east]]) { p.cut(R(q, IN - 2.75, r, IN - 2), null, 0.4); p.cut(R(q, fin, r, IN - 2.75), 'gypsum', 0.5); }
  p.cut(R(a, IN - 2.75, c, IN - 2), 'wood', 0.5);
  p.cut(R(a, 208, a + 0.5, IN - 2.75), 'gypsum', 0.5); p.cut(R(b - 0.5, 208, b, f.z), 'gypsum', 0.5); p.cut(R(c - 0.5, f.z, c, fin), 'gypsum', 0.5); p.cut(R(b, f.z - 0.5, c, f.z), 'gypsum', 0.5);
  p.cut(R(a + 0.5, 208, b - 0.5, 209.5), 'wood', 0.6); p.cut(R(a + 0.5, 209.5, b - 0.5, 211), 'wood', 0.6);
  p.cut(R(a + 0.5, f.z, c - 0.5, f.z + 1.5), 'wood', 0.6); p.cut(R(a + 0.5, IN - 4.25, c - 0.5, IN - 2.75), 'wood', 0.6);
  p.cut(R(a + 0.5, f.z + 1.5, c - 0.5, IN - 4.25), null, 0.4);
  pipe(p, s[0], v(s[2]), 3.5);
  p.dashed('thin', [s[0] - 1.75, v(s[2] + 2)], [s[0] - 1.75, v(P.D + 1)], 2.4, 1.4); p.dashed('thin', [s[0] + 1.75, v(s[2] + 2)], [s[0] + 1.75, v(P.D + 1)], 2.4, 1.4);
  p.say('BATH 1', [a - 7, v(220)], TXT.note, { bold: true }); p.say('ENTRY', [c + 6.5, v(220)], TXT.note, { bold: true });
  p.column(x + 140, y - HEAD - 4, [
    [['POCKET DOOR’S OPENING'], [a + 2, v(205)]], [['DOUBLE STUD BESIDE IT, 2×4s'], [b - 1, v(210)]], [['FROM HERE ON, 2×6s:', 'THE WALL IS 2″ THICKER'], [c - 0.2, v(213)]], [['3″ DRAIN, DOWN. STEEL STRAPS', 'WHERE IT CUTS THE PLATES'], [s[0] + 1.6, v(s[2])]], [['MINERAL WOOL ROUND IT FOR NOISE'], [c - 1.4, v(226.5)]], [['FOAM CARRIED ON BEHIND THE WALL'], [c + 6, v(IN - 1)]], [['OUT THROUGH A SLEEVE BELOW THE SLAB'], [s[0] + 1.75, v(P.D - 2)]]], 6);
  const q = p.oy + v(P.D) * Z; p.dims([a, c], q - 9, { from: q - 3 }); p.dims([v(fin), v(f.z)], p.ox + west * Z - 6, { upright: true, from: p.ox + west * Z - 2 });
}
// From above: how each kind of wall is layered and spaced. Under each material, what it adds:
// usual handbook figures (hollow block 1.1, drywall 0.45, ½″ plywood 0.6, vinyl siding 0.6, a
// ¾″ space facing foil 2.8). WHOLE: the wall with its air films, less what the strips and
// screws, or 2×6s over a quarter of it, let through.
const WHOLE = { T: 'WHOLE WALL: ABOUT R-17', U: 'WHOLE WALL: ABOUT R-17', V: 'NOT INSULATED' };
function wallAbove(p, P, x, y, kind, from) { // T, U, V
  const t = P.t, L = 34, Z = 3;
  heading(p, kind, { T: 'FIRST-FLOOR WALL, FROM ABOVE', U: 'SECOND-FLOOR WALL, FROM ABOVE', V: 'INSIDE WALL, FROM ABOVE' }[kind], x, y, Z, { extra: WHOLE[kind], from });
  place(p, x + 24, y, Z, 0, L);
  const X = x + 24 + { T: 76, U: 62, V: 50 }[kind], Y = y - HEAD - 4;
  if (kind === 'T') {
    const a = t + 2, s = a + 0.75, d = s + 0.5;
    for (const [q, r] of [[0, 7.8], [8.2, 23.8], [24.2, L]]) { p.cut(rect(0, q, t, r), 'block'); for (const [m, n] of q === 0 ? [[-1, 6.5]] : r === L ? [[25.6, L + 1]] : [[9.6, 15.3], [16.7, 22.4]]) p.cut(rect(1.3, Math.max(0, m), t - 1.3, Math.min(L, n)), null, 0.4); }
    p.cut(rect(t, 0, a, L), 'foam', 0.5); p.cut(rect(a, 0, s, L), null, 0.4); p.cut(rect(s, 0, d, L), 'gypsum', 0.5);
    for (const q of [8, 24]) { p.cut(rect(a, q - 1.25, s, q + 1.25), 'wood', 0.6); masonryScrew(p, s, q); }
    p.column(X, Y, [[['EXISTING BLOCK, 7⅝″, BARE OUTSIDE', '(R-1)'], [t - 1, 31]], [['2″ FOIL-FACED FOAM, SEAMS TAPED', '(R-13)'], [t + 1, 28]], [['1×3 FURRING STRIPS AT 16″, SEE J'], [a + 0.4, 23.4]], [['½″ DRYWALL, PAINTED', '(R-0.5)'], [s + 0.3, 17.5]], [['¾″ SPACE BETWEEN THE STRIPS, FOR WIRES', '(R-2.8, FACING THE FOIL)'], [a + 0.4, 13.5]]], 7);
    p.dims([0, t, a, s, d], p.oy - 9, { from: p.oy - 2 }); p.dims([0, t, d], p.oy - 50, {}); p.dims([0, d], p.oy - 76, {});
  } else if (kind === 'U') {
    p.cut(rect(-0.75, 0, 0, L), null, 0.4); for (let q = 4; q < L; q += 12) p.cut(rect(-1.25, q, -0.75, q + 1.5), null, 0.4);
    p.cut(rect(0, 0, 0.5, L), 'grain', 0.5); p.cut(rect(0.5, 0, 6, L), null, 0.5); p.cut(rect(6, 0, 6.5, L), 'gypsum', 0.5);
    for (const q of [8, 24]) p.cut(rect(0.5, q - 0.75, 6, q + 0.75), 'wood', 0.6);
    for (const [q, r] of [[0, 7.2], [8.8, 23.2], [24.8, L]]) p.batts([0.7, q], [0.7, r], [5.1, 0]);
    p.column(X, Y, [[['BOARD AND BATTEN VINYL SIDING, HOUSE WRAP', '(R-0.6)'], [-0.4, 31]], [['½″ PLYWOOD', '(R-0.6)'], [0.25, 28]], [['2×6 STUDS AT 16″'], [4.5, 24]], [['BATTS, 5½″', '(R-21)'], [4.5, 17.5]], [['½″ DRYWALL, PAINTED', '(R-0.5)'], [6.25, 12]]], 7);
    p.dims([0, 0.5, 6, 6.5], p.oy - 9, { from: p.oy - 2 }); p.dims([0, 6.5], p.oy - 40, {});
  } else {
    p.cut(rect(0, 0, 0.5, L), 'gypsum', 0.5); p.cut(rect(0.5, 0, 4, L), null, 0.5); p.cut(rect(4, 0, 4.5, L), 'gypsum', 0.5);
    for (const q of [8, 24]) p.cut(rect(0.5, q - 0.75, 4, q + 0.75), 'wood', 0.6);
    p.column(X, Y - 14, [[['½″ DRYWALL, BOTH SIDES', '(R-0.5 EACH)'], [4.25, 28]], [['2×4 STUDS AT 16″'], [3, 24]], [['SOUND BATTS ROUND THE BATHS'], [2.5, 16]]], 10);
    p.dims([0, 0.5, 4, 4.5], p.oy - 9, { from: p.oy - 2 }); p.dims([0, 4.5], p.oy - 48, {});
  }
  p.dims([8, 24], p.ox - 12, { upright: true, from: p.ox - 5 });
}

// ---------- the sheets ----------
const GRID = { // each detail's column, and the depth of each row
  details1: { rows: [226, 206], cells: [[wallAtSlab, 0, 0], [blockTop, 1, 0], [eave, 2, 0], [ridge, 3, 0], [skylight, 0, 1], [bedroomWindow, 2, 1], [furring, 3, 1], [furringFace, 0, 2], [porchAtWall, 1, 2], [porchEdge, 2, 2], [porchPost, 3, 2]] },
  details2: { rows: [246, 238], cells: [[kitchenWindow, 0, 0], [patioEdge, 1, 0], [patioWall, 2, 0], [rake, 3, 0], [trench, 0, 1], ...['T', 'U', 'V'].map((k, i) => [(p, P, x, y) => wallAbove(p, P, x, y, k), i + 1, 1]), [patioDoor, 0, 2], [joistHole, 2, 2], [stackWall, 3, 2]] },
};
export function detailSheet(cfg, which) {
  const p = new Pen(), P = parts(cfg), { rows, cells } = GRID[which];
  for (const [draw, c, r] of cells) draw(p, P, c * COL, -rows.slice(0, r).reduce((a, b) => a + b, 0));
  return p;
}
// The wall details for a plan sheet, lying flat at height y, one under the other from (x, z)
// (far enough apart for the propane tanks beside the house to show between them), and their
// bubbles on the plan's walls: spots: [[letter, [x, z] on the wall, [x, z] of the bubble], …]
export function planDetails(cfg, spots, colors, { x, y, z }) {
  const p = new Pen(), q = new Pen();
  spots.filter(([k]) => 'TUV'.includes(k)).forEach(([k], i) => wallAbove(p, parts(cfg), 0, -i * 372, k, 'WHERE THE PLAN’S BUBBLE POINTS'));
  for (const [k, at, spot] of spots) callout(q, k, [at[0], -at[1]], 9, [spot[0], -spot[1]]);
  const { group, area } = p.build(colors, 0), dx = x - area.x0, dz = z + area.y1, on = q.build(colors, 0).group;
  for (const g of [group, on]) g.rotation.x = -Math.PI / 2;
  group.position.set(dx, y, dz); on.position.set(0, y, 0);
  group.userData.snaps = p.snaps.map(([a, b, c, d]) => [a + dx, b - dz, c + dx, d - dz]);
  group.userData.spots = q.spots; // (already the plan's: x, and north up)
  group.userData.cells = p.cells.map((c) => ({ x0: c.x0 + dx, x1: c.x1 + dx, y0: c.y0 - dz, y1: c.y1 - dz, s: c.s })); // (up the sheet is north, −z)
  return { groups: [group, on], area: { x0: x, x1: area.x1 + dx, z0: z, z1: dz - area.y0 } };
}
