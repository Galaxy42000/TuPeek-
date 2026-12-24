// Printable drawings of what holds up the second floor's air handler, drawn from the same
// numbers as the 3D models (hallSupports in rooms/heatShared.js). Run:
// node drawings/makeSupports.mjs (needs Playwright); writes
// drawings/second-floor-air-handler-supports.pdf, two 17 × 11 sheets.
import { fileURLToPath } from 'node:url';
import v9 from '../rooms/building9.js';
import v11 from '../rooms/building11.js';
import { FLOOR2 } from '../rooms/crawlShared.js';
import { ft, text, notes, dim, leader, sheet, rect, writePdf } from './lib.mjs';

const FILL = { wood: '#f0dfc2', steel: '#aab3b8', supply: '#f6b79c', return: '#a9cbe8', unit: '#59646e', line: '#a45fd0', condensate: '#2aa198' };
// a drawing of the parts: u, v pick the paper axes from [x, y, z]; only parts crossing `cut`
function view(v, { ox, oy, k, u, w, cut = () => true, skip = () => false, order }) {
  const X = (a) => ox + a * k, Y = (b) => oy + b * k;
  const boxes = v.hvac.filter((p) => p.near && !skip(p)).flatMap((p) => (p.boxes || []).map((b) => ({ p, b: [b[0], b[1] - FLOOR2, b[2], b[3], b[4] - FLOOR2, b[5]] }))).filter(({ b, p }) => cut(b, p));
  boxes.sort((a, c) => (order(a.p) - order(c.p)));
  const box = (b, fill, extra = '') => { const a = [u(b.slice(0, 3)), u(b.slice(3))].sort((q, r) => q - r), c = [w(b.slice(0, 3)), w(b.slice(3))].sort((q, r) => q - r);
    return `<rect x="${X(a[0])}" y="${Y(c[0])}" width="${(a[1] - a[0]) * k}" height="${(c[1] - c[0]) * k}" style="fill:${fill};stroke:#333;stroke-width:.7" ${extra}/>`; };
  return { X, Y, box, svg: boxes.map(({ p, b }) => box(b, p.id === 'Vibration isolators' ? '#1f2224' : p.id === 'Drywall furring' ? '#d9dee0' : FILL[p.kind], p.kind === 'supply' || p.kind === 'return' ? 'opacity=".85"' : '')).join('') };
}
const RANK = { return: 1, supply: 1, unit: 2, wood: 3, steel: 4 }, rank = (p) => (p.id === 'Drywall furring' ? 0 : RANK[p.kind] ?? 5);
const DRY = '#e9e9e6', WALL = '#c9ccd0';
const COMMON = ['#THE UNIT', 'Slim ducted air handler, about 60 lb. It hangs on four ⅜″ threaded rods, 15 to 20 lb on each, with a rubber isolator at each corner.', 'Each rod hangs from a steel angle clip on the side of a 2×4 joist, two ¼″ × 1½″ structural screws per clip.', 'Nothing hangs from the roof rafters, and nothing rests on the drywall.',
  '#DUCTS', '1″ galvanized strap under the hall duct about every 4′, screwed to a joist. Canvas collars join the ducts to the unit.',
  '#CEILING BELOW', '⅝″ drywall on ⅞″ steel furring at 16″, a little closer or wider at the grilles, fixed to 2×2 nailers. It does not touch the unit.', 'Access panel under the unit, 26″ wide and as long as the unit, so the unit can be lowered out in one piece. Undo the rods from below.', 'Float switch in the unit\'s drain pan, to stop it before water reaches the ceiling.'];

function sheet9() {
  const F = v9.hvac, k1 = 50 / 12, k2 = 100 / 12;
  let s = text(120, 62, 'SECOND FLOOR AIR HANDLER: SUPPORT PLAN', 'big') + text(620, 62, '½″ = 1′-0″, seen from above', 't');
  const P = view(v9, { ox: 130 - 150 * k1, oy: 130 - 150 * k1, k: k1, u: (q) => q[0], w: (q) => q[2], order: rank, skip: (p) => p.id === 'Drywall furring' || p.id === 'Soffit edge' || p.id === 'Soffit nailer' });
  const wall = (V, b) => V.box(b, WALL);
  s += wall(P, [150, 0, 150, 403, 0, 154.5]) + wall(P, [150, 0, 154.5, 156.5, 0, 206]) + wall(P, [396, 0, 154.5, 400.5, 0, 206]) + P.svg;
  s += dim(P.X(156.5), P.Y(214), P.X(396), P.Y(214), '19′-11½″ clear') + dim(P.X(174.25), P.Y(203), P.X(189.75), P.Y(203), '15½″', 14) + dim(P.X(145), P.Y(154.5), P.X(145), P.Y(190), '3′-0″', -5);
  s += leader(P.X(182), P.Y(172), P.X(196), P.Y(143), 'Air handler 2', 'lb') + leader(P.X(174.25), P.Y(187.1), P.X(166), P.Y(222), 'Rods, 4', 'lb') + leader(P.X(255), P.Y(185), P.X(262), P.Y(203), '2×4 joists, 16″ o.c. or closer', 'lb') + leader(P.X(345), P.Y(189.1), P.X(352), P.Y(201), 'LVL beam', 'lb') + leader(P.X(300), P.Y(155.2), P.X(312), P.Y(143), '2×4 ledger on the wall studs', 'lb') + leader(P.X(272.2), P.Y(166), P.X(248), P.Y(143), 'Duct strap', 'lb', 'end') + leader(P.X(153), P.Y(189), P.X(140), P.Y(229), 'Doubled studs over the porch door', 'lb') + leader(P.X(397), P.Y(190), P.X(390), P.Y(229), 'Let-in 2×12 and doubled studs by the laundry door', 'lb', 'end');
  // section A: through the unit, looking east (north on the left)
  const top = 500; s += text(120, top, 'SECTION THROUGH THE UNIT, LOOKING EAST', 'big2') + text(120, top + 17, '1″ = 1′-0″. Heights are above the second floor.', 't');
  const A = view(v9, { ox: 160 - 148 * k2, oy: top + 80 + 116 * k2, k: k2, u: (q) => q[2], w: (q) => -q[1], order: rank, cut: (b, p) => b[0] < 191 && b[3] > 173 && p.id !== 'Beam studs' });
  s += wall(A, [0, 78, 150, 0, 120, 154.5]) + A.svg + A.box([0, 96, 154.5, 0, 96.62, 190.5], DRY) + A.box([0, 96, 190, 0, 112, 190.5], DRY);
  const LA = (y, z, dx, dy, t, a) => leader(A.X(z), A.Y(-y), A.X(z) + dx, A.Y(-y) + dy, t, 'lb', a);
  s += LA(110.3, 155.3, -8, -64, '2×4 ledger') + LA(110.5, 168, 14, -40, '2×4 joist') + LA(107.5, 187.1, 52, -46, '⅜″ rod with angle clip') + LA(105.3, 187.4, 63, 0, 'Rubber isolator') + LA(103, 189, 50, 12, '1¾″ × 11⅞″ LVL') + LA(98, 189, 50, 14, '2×4 under the beam') + LA(96.3, 180, 40, 40, 'Access panel, ⅝″ drywall') + LA(97.3, 155.2, 6, 58, '2×2 nailer');
  s += text(A.X(172), A.Y(-101.5), 'AIR HANDLER 2', 'h', 'middle').replace('<text', '<text style="fill:#fff"') + dim(A.X(147), A.Y(-96), A.X(147), A.Y(-112), '16″', -5) + text(A.X(172), A.Y(-84), '8′-0″ to the hall floor', 't', 'middle');
  // section B: along the unit, looking north (west on the left)
  const bx = 672; s += text(bx, top, 'SECTION ALONG THE UNIT, LOOKING NORTH', 'big2') + text(bx, top + 17, '1″ = 1′-0″', 't');
  const B = view(v9, { ox: bx + 20 - 150 * k2, oy: top + 80 + 116 * k2, k: k2, u: (q) => q[0], w: (q) => -q[1], order: (p) => (p.id === 'Soffit ledger' ? -1 : rank(p)), cut: (b, p) => b[0] < 215 && b[3] <= 216 && !['Beam studs', 'Soffit beam', 'Soffit edge'].includes(p.id) });
  s += wall(B, [150, 78, 0, 156.5, 120, 0]) + `<rect x="${B.X(156.5)}" y="${B.Y(-112)}" width="${(214 - 156.5) * k2}" height="${3.5 * k2}" style="fill:#f8efdd;stroke:#8a6a3a;stroke-width:.6"/>` + B.svg + B.box([203, 98, 0, 214, 106, 0], FILL.supply) + B.box([156.5, 96, 0, 214, 96.62, 0], DRY) + B.box([158, 95.7, 0, 169.5, 96.7, 0], '#a9cbe8') + `<rect x="${B.X(171.25)}" y="${B.Y(-96.62)}" width="${26 * k2}" height="${0.62 * k2}" style="fill:#fff;stroke:#b3261e;stroke-width:1.4"/>`;
  const LB = (y, x, dx, dy, t, a) => leader(B.X(x), B.Y(-y), B.X(x) + dx, B.Y(-y) + dy, t, 'lb', a);
  s += LB(110, 172.75, -22, -52, '2×4 joists beside the unit') + LB(103, 164, -4, 116, 'Return air', 'start') + LB(103.5, 209, 0, 116, 'Supply duct', 'middle') + dim(B.X(171.25), B.Y(-91.5), B.X(197.25), B.Y(-91.5), '26″ access panel', 15);
  s += text(B.X(182.5), B.Y(-101.5), 'AIR HANDLER 2', 'h', 'middle').replace('<text', '<text style="fill:#fff"');
  s += notes(1240, 130, ['#HOW IT IS HELD', 'The dropped ceiling is a frame of its own: 2×4 joists across the top, from a ledger on the hall\'s north wall to one beam along the open south edge.', 'Beam: 1¾″ × 11⅞″ LVL, 20′ wall to wall, hidden in the face. About 25 lb per foot. Checked at 40 lb per foot: L/800, about 25% stressed.', 'Beam ends: face-mount hangers, up to about 430 lb each. Ledger: two ¼″ × 4½″ structural screws in every stud.', ...COMMON, '#CONFIRM', 'Engineer: beam, hangers and the header over the porch door. Installer: the unit\'s real size, weight and bracket spacing.'], 58);
  return sheet('M1', 'Air handler supports', 'As noted, on 17 × 11 paper', s, 'VERSIONS 9 AND 10');
}
function sheet11() {
  const k1 = 62.5 / 12, k2 = 100 / 12;
  let s = text(120, 62, 'SECOND FLOOR AIR HANDLER: SUPPORT PLAN', 'big') + text(620, 62, '⅝″ = 1′-0″, seen from above, east at the top', 't');
  const P = view(v11, { ox: 140 - 50 * k1, oy: 130 + 170 * k1, k: k1, u: (q) => q[2], w: (q) => -q[0], order: rank, skip: (p) => p.id === 'Drywall furring' || p.id === 'Soffit nailer' });
  s += P.box([165, 0, 49.6, 169.5, 0, 240.5], WALL) + P.box([118, 0, 50, 122.5, 0, 240.5], WALL) + P.box([118, 0, 234, 169.5, 0, 240.5], WALL) + P.svg;
  s += dim(P.X(46), P.Y(-122.5), P.X(46), P.Y(-165), '3′-6½″', -5) + dim(P.X(200.5), P.Y(-108), P.X(216.5), P.Y(-108), '16″', 14) + dim(P.X(60), P.Y(-108), P.X(188), P.Y(-108), '2×4 joists at 16″ o.c.', 14);
  s += leader(P.X(208), P.Y(-144), P.X(196), P.Y(-178), 'Air handler 2', 'lb') + leader(P.X(216.5), P.Y(-159), P.X(222), P.Y(-178), 'Rods, 4', 'lb') + leader(P.X(100), P.Y(-164.3), P.X(108), P.Y(-178), '2×4 ledger, both walls', 'lb') + leader(P.X(77.2), P.Y(-138.5), P.X(70), P.Y(-100), 'Duct strap', 'lb') + text(P.X(54), P.Y(-142), '← NORTH', 'xs', 'middle', -90);
  const top = 560; s += text(120, top, 'SECTION THROUGH THE UNIT, LOOKING NORTH', 'big2') + text(120, top + 17, '1″ = 1′-0″. Heights are above the second floor.', 't');
  const A = view(v11, { ox: 160 - 116 * k2, oy: top + 80 + 116 * k2, k: k2, u: (q) => q[0], w: (q) => -q[1], order: rank, cut: (b, p) => b[2] < 202 && b[5] > 198 });
  s += A.box([118, 78, 0, 122.5, 120, 0], WALL) + A.box([165, 78, 0, 169.5, 120, 0], WALL) + A.svg + A.box([122.5, 96, 0, 165, 96.62, 0], DRY);
  const LA = (y, x, dx, dy, t, a) => leader(A.X(x), A.Y(-y), A.X(x) + dx, A.Y(-y) + dy, t, 'lb', a);
  s += LA(110.3, 123.2, 6, -54, '2×4 ledger') + LA(110.5, 145, 10, -48, '2×4 joist, wall to wall') + LA(107.5, 159, 86, -34, '⅜″ rod with angle clip') + LA(105.3, 159.4, 83, 0, 'Rubber isolator') + LA(97.4, 164.2, 43, 14, '2×2 nailer') + LA(96.3, 146, -20, 44, 'Access panel, ⅝″ drywall', 'end');
  s += text(A.X(144), A.Y(-101.5), 'AIR HANDLER 2', 'h', 'middle').replace('<text', '<text style="fill:#fff"') + dim(A.X(115), A.Y(-96), A.X(115), A.Y(-112), '16″', -5) + text(A.X(144), A.Y(-84), '8′-0″ to the hall floor', 't', 'middle');
  const bx = 720; s += text(bx, top, 'SECTION ALONG THE UNIT, LOOKING EAST', 'big2') + text(bx, top + 17, '1″ = 1′-0″', 't');
  const B = view(v11, { ox: bx + 10 - 180 * k2, oy: top + 80 + 116 * k2, k: k2, u: (q) => q[2], w: (q) => -q[1], order: rank, cut: (b, p) => b[2] > 180 && b[5] <= 240 && !['Soffit ledger', 'Soffit nailer', 'Hall takeoffs'].includes(p.id) });
  const roof = (z) => 108 + (234 - z) * (5 / 12); // the sloped ceiling
  s += B.box([0, 78, 234, 0, 108, 240.5], WALL) + `<polyline points="${B.X(207)},${B.Y(-roof(207))} ${B.X(234)},${B.Y(-roof(234))}" style="stroke:#333;stroke-width:1.4"/>` + B.box([0, 98, 180, 0, 106, 188], FILL.supply) + B.svg + B.box([0, 96, 180, 0, 96.62, 234], DRY) + B.box([0, 95.7, 222.75, 0, 96.7, 232.5], '#a9cbe8') + `<rect x="${B.X(195.25)}" y="${B.Y(-96.62)}" width="${25.9 * k2}" height="${0.62 * k2}" style="fill:#fff;stroke:#b3261e;stroke-width:1.4"/>`;
  const LB = (y, z, dx, dy, t, a) => leader(B.X(z), B.Y(-y), B.X(z) + dx, B.Y(-y) + dy, t, 'lb', a);
  s += LB(110, 199, -60, -52, '2×4 joists beside the unit') + LB(roof(226), 226, 6, -40, 'Sloped ceiling') + LB(103, 184, -4, 116, 'Supply duct') + LB(103, 228, -14, 116, 'Return air') + dim(B.X(195.25), B.Y(-91.5), B.X(221.15), B.Y(-91.5), '26″ access panel', 15);
  s += text(B.X(208.5), B.Y(-101.5), 'AIR HANDLER 2', 'h', 'middle').replace('<text', '<text style="fill:#fff"');
  s += notes(1240, 130, ['#HOW IT IS HELD', 'The hall has a wall on each side, so no beam is needed: 2×4 joists span 3′-6½″ from wall to wall across the top of the dropped ceiling.', 'Joists sit in hangers on 2×4 ledgers. Ledgers: two ¼″ × 4½″ structural screws in every stud.', 'The last 11″ at the south end is under the roof\'s slope and needs no joist.', ...COMMON, '#CONFIRM', 'Installer: the unit\'s real size, weight and bracket spacing, before the joists beside it are set.'], 58);
  return sheet('M2', 'Air handler supports', 'As noted, on 17 × 11 paper', s, 'VERSION 11');
}
await writePdf([sheet9(), sheet11()], fileURLToPath(new URL('./second-floor-air-handler-supports.pdf', import.meta.url)), process.argv[2], 'msheet');
