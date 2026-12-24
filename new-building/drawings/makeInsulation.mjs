// Printable wall sections for the rigid insulation outside the block (versions 9, 10 and 11),
// from the numbers in rooms/exteriorFoam.js. Run: node drawings/makeInsulation.mjs (needs
// Playwright); writes drawings/exterior-insulation.pdf, four 17 × 11 sheets.
import { fileURLToPath } from 'node:url';
import v9 from '../rooms/building9.js';
import v11 from '../rooms/building11.js';
import { FLOOR2, RAISE } from '../rooms/crawl9.js';
import { FOAM, OUT_SIDING, OUT_STONE } from '../rooms/exteriorFoam.js';
import { WALL, BENCH } from '../rooms/grading.js';
import { text, notes, dim, leader, sheet, writePdf, plan, shell, line, W, D, ft } from './lib.mjs';

const C = { block: '#c9ccd0', foam: '#bcd6e8', xps: '#e8c3cf', fur: '#e2bd84', board: '#b9bbb8', stone: '#8f9498', siding: '#e9e7e0', wood: '#f0dfc2', dry: '#eeeeea', metal: '#4a4d50', win: '#33373a', soil: '#d9cfb8', conc: '#d5d5d1', oak: '#c9a97c' };
const T = 7.625, F = FOAM.depth, S = F + FOAM.furring, G = WALL, FT = v9.grade - 28; // the ground at the wall; the top of the footing (assumed)
// one detail: u = inches out from the block's outside face, y = height above the first floor
function view(ox, oy, k, u0, y1, gap = [1e9, 0]) { // gap: [y, inches left out above it]
  const Y = (y) => oy + (y1 - (y > gap[0] ? y - gap[1] : y)) * k, X = (u) => ox + (u - u0) * k;
  return { X, Y, r: (a, b, c, d, fill, st = '#333', w = 0.7) => `<rect x="${X(Math.min(a, c))}" y="${Y(Math.max(b, d))}" width="${Math.abs(c - a) * k}" height="${Y(Math.min(b, d)) - Y(Math.max(b, d))}" style="fill:${fill};stroke:${st};stroke-width:${w}"/>`,
    L: (y, u, dx, dy, t, a) => leader(X(u), Y(y), X(u) + dx, Y(y) + dy, t, 'lb', a) };
}
const y0 = 40, y2 = 88; // the window's sill and head
function make(o) {
  const out = o.stone ? OUT_STONE : OUT_SIDING, top = o.top;
  const face = (V, a, b) => V.r(S - 0.75, a, S, b, C.fur) + (o.stone ? V.r(S, a, S + 0.5, b, C.board) + V.r(S + 0.5, a, out, b, C.stone) : V.r(S + 0.75, a, out, b, C.siding) + V.r(S, a, S + 0.75, b, '#fff') + Array.from({ length: 12 }, (_, i) => [-35 + 24 * i, -31.5 + 24 * i]).concat([[top - 3.5, top], [y0 - 3.5, y0], [y2, y2 + 3.5]]).map(([p, q]) => [Math.max(p, a), Math.min(q, b)]).filter(([p, q]) => q - p > 0.3).map(([p, q]) => V.r(S, p, S + 0.75, q, '#edcf9d')).join(''));
  const faceName = o.stone ? 'Thin stone veneer on ½″ cement board' : 'Siding';
  // 1: at the ground
  let s = text(120, 62, `WALL SECTIONS: INSULATION OUTSIDE THE BLOCK, ${o.stone ? 'STONE' : 'SIDING'} FACE`, 'big');
  const A = view(150, 130, 100 / 12, -24, 10); s += text(120, 100, '1. AT THE GROUND AND THE RAISED FLOOR', 'big2') + text(120, 116, '1″ = 1′-0″', 't');
  s += A.r(-24, FT - 12, -T, -RAISE - 4, C.soil, 'none') + A.r(0, FT - 12, 24, G, C.soil, 'none') + A.r(S + 1, FT - 11, 19, FT + 4, '#c4c0b6', '#777') + A.r(-T - 4, FT - 8, 4, FT, C.conc) + A.r(-T, FT, 0, 10, C.block) + A.r(-24, -RAISE - 4, -T, -RAISE, C.conc);
  s += A.r(0, FT, F, G + 12, C.xps) + A.r(0, G, F, G + FOAM.base, '#fff', '#b3261e', 1.3) + A.r(0, G + 12, F, 10, C.foam) + A.r(F, FT, F + 0.5, G, '#6b5a48') + A.r(F, G - 2, F + 0.75, G + FOAM.base, C.metal) + face(A, G + FOAM.base, 10);
  s += `<polyline points="${[[-0.12, G + 3], [-0.12, FT + 0.2], [4.15, FT + 0.2], [4.15, FT - 8]].map(([u, y]) => `${A.X(u)},${A.Y(y)}`).join(' ')}" style="stroke:#111;stroke-width:3;fill:none"/><circle cx="${A.X(8.5)}" cy="${A.Y(FT - 6.5)}" r="${2.25 * 100 / 12}" style="fill:#fff;stroke:#111;stroke-width:1.6;stroke-dasharray:5 3"/>`;
  s += A.r(-24, -7, -T, -1.5, C.wood) + A.r(-T - 1.5, -7, -T, -1.5, '#cfcb97') + A.r(-24, -1.5, -T, -0.75, C.wood) + A.r(-24, -0.75, -T, 0, C.oak);
  s += A.L(5, F / 2, 74, -20, '3″ rigid foam') + A.L(0, S - 0.4, 66, -20, '1×4 furring at 16″') + A.L(-3, out - 0.4, 46, -4, faceName) + (o.stone ? '' : A.L(8.6, S + 0.4, 60, -10, 'Level 1×4 strips at 24″')) + A.L(G + 3.5, 1.5, 70, 2, 'Removable strip and metal cover, 7¾″') + A.L(-30, 1.5, 70, 0, 'XPS foam, down to the footing') + A.L(-38, 0, 82, 8, 'Waterproof membrane on the block') + A.L(-46, F + 0.3, 54, 16, 'Drainage board, fabric outside') + A.L(FT - 6.5, 9.5, 92, -14, '4″ perforated drain') + A.L(FT - 2, 17, 28, -24, 'Washed stone in filter fabric') + A.L(FT - 5, -5, -60, 34, 'Footing: find by digging', 'end');
  s += text(A.X(-23), A.Y(-9.5), 'Joists on ledger', 'xs') + text(A.X(-23), A.Y(-RAISE - 2.9), 'Existing slab', 'xs') + text(A.X(-T / 2) + 4, A.Y(-20), 'BLOCK', 'xs', 'middle', -90) + text(A.X(11), A.Y(G - 4), 'New ground, 12″', 'xs') + text(A.X(11), A.Y(G - 5.6), 'below the subfloor', 'xs') + text(A.X(-23), A.Y(-25), 'CRAWL SPACE', 'xs');
  // 2: at a window
  const k = 150 / 12, B = view(700, 140, k, -13, 64, [48, 32]);
  s += text(660, 100, '2. AT A WINDOW', 'big2') + text(660, 116, '1½″ = 1′-0″', 't');
  for (const [a, b] of [[33, y0], [y2, 96]]) s += B.r(-T, a, 0, b, C.block) + B.r(0, a, F, b, C.foam) + face(B, a, b);
  s += B.r(-T, y0, out, y0 + 0.75, C.win) + B.r(-T, y2 - 0.75, out, y2, C.win) + B.r(-2, y0 + 0.75, 2, 48, '#7e878d') + B.r(-2, 80.2, 2, y2 - 0.75, '#7e878d') + B.r(-0.1, y0 + 2.5, 0.1, 48, '#9ec3d0') + B.r(-0.1, 80.2, 0.1, y2 - 2.5, '#9ec3d0') + B.r(-2, y0 - 2.5, out + 1.5, y0, C.conc);
  s += B.L(y0 - 1.2, out + 1, 26, 24, 'Sill, sloped and flashed') + B.L(45, 1.8, 82, -10, 'Window frame, lapped') + text(B.X(1.8) + 86, B.Y(45) + 9, 'by the foam', 'lb') + B.L(y2 - 0.4, 4.5, 40, 26, 'Lining out to the face') + B.L(93.5, 1.5, 66, -10, '3″ foam') + dim(B.X(0), B.Y(33) + 18, B.X(out), B.Y(33) + 18, o.stone ? '5¾″' : '5¼″', 15) + dim(B.X(-T), B.Y(33) + 18, B.X(0), B.Y(33) + 18, '7⅝″', 15);
  s += text(B.X(-T / 2), B.Y(92), 'BLOCK', 'xs', 'middle') + text(B.X(-11.5), B.Y(47.2), 'INSIDE', 'xs', 'middle', -90) + text(B.X(-11), B.Y(48) - 3, '(height cut)', 'xs');
  // 3: at the second floor
  const K = view(700, 645, k, -13, 134); s += text(660, 605, '3. AT THE SECOND FLOOR', 'big2') + text(660, 621, '1½″ = 1′-0″', 't');
  s += K.r(-T, 108, 0, o.H, C.block) + K.r(-13, 108.75, -T, FLOOR2 - 1.5, C.wood) + K.r(-13, FLOOR2 - 1.5, -6.5, FLOOR2 - 0.75, C.wood) + K.r(-13, FLOOR2 - 0.75, -6.5, FLOOR2, C.oak) + K.r(-6.5, o.H, -0.5, 134, C.wood) + K.r(-0.5, o.H, 0, 134, C.siding) + K.r(-7, FLOOR2, -6.5, 134, C.dry);
  s += K.r(0, 108, F, top, C.foam) + face(K, 108, top);
  const cap = o.stone ? 2 : 0.75; s += `<polygon points="${[[0, top + cap + 0.5], [out + (o.stone ? 1.5 : 0.75), top + cap - 0.3], [out + (o.stone ? 1.5 : 0.75), top], [0, top]].map(([u, y]) => `${K.X(u)},${K.Y(y)}`).join(' ')}" style="fill:${o.stone ? '#9fa3a6' : C.metal};stroke:#333;stroke-width:.7"/><polyline points="${K.X(0.15)},${K.Y(top + cap + 5)} ${K.X(0.15)},${K.Y(top + cap + 0.6)} ${K.X(out + 1.6)},${K.Y(top + cap - 0.15)}" style="stroke:#b3261e;stroke-width:1.6"/>`;
  s += K.L(top + cap / 2, out + 0.4, 34, 4, o.stone ? 'Sloped stone cap' : 'Sloped metal cap') + K.L(top + cap + 3.6, 0.15, 80, -18, 'Flashing up behind the siding') + K.L(112, 1.5, 74, 14, '3″ foam, past the floor\'s edge') + text(K.X(-3.4), K.Y(128), '2×6 WALL', 'xs', 'middle', -90) + text(K.X(-12.6), K.Y(113.5), '2nd floor', 'xs') + text(K.X(-T / 2), K.Y(110), 'BLOCK', 'xs', 'middle');
  s += notes(1240, 130, ['#LAYERS, FROM THE BLOCK OUT', '1. Fluid-applied coating on the clean block: waterproof and airtight. Patch and tie it into every opening.', '2. Rigid foam, 3″ in two 1½″ layers, seams staggered, outer seams taped. Foil-faced polyiso, about R-17. XPS from 12″ above the ground down to the footing.', '3. Vertical 1×4 pressure-treated furring at 16″, screwed through the foam into the block. The ¾″ gap drains and dries the wall. Insect screen at the bottom and top.',
    ...(o.stone ? ['4. ½″ cement board, water barrier, lath and scratch coat as the stone maker asks, then thin veneer of 15 lb per sq ft or less.'] : ['4. Level 1×4 strips at 24″, screwed to the vertical ones: vertical siding needs them to nail to. The gap behind still drains.', '5. Siding on the level strips.']),
    '#OPENINGS', 'Windows sit at the block\'s outside edge so the foam laps the frame. Line the opening with a treated wood or metal box out to the face, flashed at the head and sill.', 'Doors stay where they are; their frames extend out the same way.', '#INSIDE', 'The block stays bare or painted: no foam and no plastic sheeting inside. No floor space is lost.', '#BELOW THE GROUND', '60-mil waterproof membrane on the block, lapped over the footing, behind the XPS; dimpled drainage board outside it; 4″ perforated drain at the footing. See sheet A4.', '#TERMITES', 'The 7¾″ strip above the ground lifts off, so the block can be checked. Fill the cells at the ground line.',
    '#TO CONFIRM', `Screw size and spacing through 3″ of foam for the ${o.stone ? 'stone\'s' : 'siding\'s'} weight${o.stone ? ', and whether a steel angle is needed at the base' : ''}. Insulation level with the inspector.`], 58);
  return sheet(o.no, 'Exterior insulation', 'As noted, on 17 × 11 paper', s, o.name);
}
// the roof at the eave, version 11's 5-in-12 slope: x = inches in from the wall's outside face,
// y above the second floor; each layer's depth is square to the slope, drawn cut plumb
function roofSheet() {
  const P = v11.roof.pitch, sec = Math.hypot(1, P), k = 150 / 12, OH = v11.roof.overhang;
  const surf = (x) => v11.roof.plate - FLOOR2 + P * x, X = (x) => 150 + (x + 22) * k, Y = (y) => 190 + (surf(36) - y) * k;
  const lay = (x0, x1, d0, d1, fill) => `<polygon points="${[[x0, d0], [x1, d0], [x1, d1], [x0, d1]].map(([x, d]) => `${X(x)},${Y(surf(x) - d * sec)}`).join(' ')}" style="fill:${fill};stroke:#333;stroke-width:.7"/>`;
  const box = (x0, y0, x1, y1, fill) => `<rect x="${X(x0)}" y="${Y(y1)}" width="${(x1 - x0) * k}" height="${(y1 - y0) * k}" style="fill:${fill};stroke:#333;stroke-width:.7"/>`;
  const [f1, f2] = v11.roof.foam.layers, a = 1.35, b = a + 1, r = a + 9.25, F1 = r + f1, F2 = F1 + f2, st = F2 + 0.75, dr = st + 0.5, E = 36;
  let s = text(120, 62, 'ROOF INSULATION: BATTS BETWEEN THE RAFTERS, FOAM UNDER THEM', 'big') + text(120, 100, 'SECTION AT THE EAVE, VERSIONS 10 AND 11 (VERSION 9 IS THE SAME AT 8-IN-12)', 'big2') + text(120, 116, '1½″ = 1′-0″', 't');
  const wt = surf(0) - r * sec; // the top of the wall, under the rafters
  s += box(0.5, 90, 6, wt, C.wood) + box(1, 90, 5.5, wt - 3, '#f3d873') + box(0, 90, 0.5, wt, C.siding) + box(6, 90, 6.5, 108.3, C.dry);
  s += lay(-OH, E, a, r, C.wood) + lay(1, E, b, r, '#f2ac6b') + lay(1, E, a, b, '#fff') + lay(-OH, E, 0.6, a, '#d8c39a') + lay(-OH - 1, E, 0, 0.6, C.win);
  s += lay(6.5, E, r, F1, '#7fb0d3') + lay(6.5, E, F1, F2, C.foam) + lay(6.5, E, F2, st, '#fff') + lay(6.5, E, st, dr, C.dry);
  for (let x = 8; x < E - 3; x += 16) s += lay(x, x + 2.5, F2, st, C.fur);
  s += box(-OH - 0.75, surf(-OH) - r * sec - 1, -OH, surf(-OH) - 0.6, C.metal);
  const at = (x, d, dx, dy, t) => leader(X(x), Y(surf(x) - d * sec), X(x) + dx, Y(surf(x) - d * sec) + dy, t, 'lb', dx < -100 ? 'end' : 'start');
  s += at(4, 0.3, -150, -120, 'Black metal roof on ⅝″ to ¾″ deck') + at(8, (a + b) / 2, -150, -148, '1″ vent gap, eave to ridge') + at(14, 6, -170, -210, 'R-30 batts, 8¼″, in 2×10 rafters');
  s += at(27, r + f1 / 2, 40, 128, 'Foam, 1½″ layer') + at(24, F1 + f2 / 2, 40, 152, 'Foam, 2″ layer, seams taped') + at(24.8, F2 + 0.4, -10, 168, '1×3 strapping at 16″') + at(18, st + 0.25, 20, 190, '½″ drywall') + at(-9, 9, 10, 130, 'Vented soffit');
  s += leader(X(3), Y(96), X(3) - 90, Y(96) + 20, '2×6 wall, R-21 batts', 'lb', 'end') + dim(X(6.5) + 14, Y(108), X(6.5) + 14, Y(90), '', 0) + text(X(6.5) + 22, Y(98), 'Ceiling still 9′-0″ here', 'lb') + text(X(20), Y(94), 'SECOND FLOOR', 'xs');
  s += notes(1240, 130, ['#LAYERS, FROM THE TOP', '1. Black standing-seam metal on the roof deck.', '2. 1″ vent gap, kept open by baffles from the vented soffit to a ridge vent.', '3. R-30 high-density batts, 8¼″, between the 2×10 rafters.', '4. Foil-faced polyiso, 3½″ in two layers (1½″ and 2″), seams staggered, about R-20.', '5. 1×3 strapping at 16″, screwed through the foam into every rafter it crosses.', '6. ½″ drywall on the strapping. The foam must be covered by it for fire safety.',
    '#WHAT IT COMES TO', 'About R-50 between the rafters. The foam also covers the rafters themselves, so the whole roof averages a U-factor near 0.021.', '#WHAT MOVES', 'The outside studs upstairs are 4⅝″ longer (5⅛″ in version 9), so the ceilings stay at 9′-0″ and the roof rises by that much. Version 10\'s upper slope rises 9¼″, to keep its window band clear.',
    '#AIRTIGHT', 'Tape the inside layer\'s seams and seal it to the walls and the ridge beam. Use thin surface lights on shallow boxes; recessed cans would cut the foam.', '#SKYLIGHTS', 'Line each well with foam, and box out the vent gap round it.', '#TO CONFIRM', 'Insulation level with the local inspector. Screw length and spacing for the strapping. The ridge beam and rafter hangers with the engineer.'], 58);
  return sheet('A3', 'Roof insulation', 'As noted, on 17 × 11 paper', s, 'VERSIONS 9, 10 AND 11');
}
// the ground round the house: a plan with the shape of the fill, and sections through the south
// bank and the crawl space door (version 9; 10 and 11 have the same shape)
function groundSheet() {
  const g = v9.grading, o = g.out, P = plan(330, 330, 0.92), run = (c, b) => (c <= 3 ? (c * b) / 3 : b + (c - 3) * 3), full = g.wall - g.low;
  const ring = (c) => { const pts = []; for (const [sx, sz, bx, bz] of [[1, 1, 'e', 's'], [0, 1, 'w', 's'], [0, 0, 'w', 'n'], [1, 0, 'e', 'n']]) for (let i = 0; i <= 10; i++) { const q = sx === sz ? i : 10 - i, a = (q / 10) * (Math.PI / 2), dx = run(c * Math.cos(a), BENCH[bx]), dz = run(c * Math.sin(a), BENCH[bz]); pts.push([sx ? W + o + dx : -o - dx, sz ? D + o + dz : -o - dz]); } return `<polygon points="${pts.map(([x, z]) => `${P.X(x)},${P.Z(z)}`).join(' ')}"`; };
  let s = text(120, 62, 'THE GROUND ROUND THE HOUSE, AND THE FOOTING DRAIN', 'big') + text(120, 100, '1. GRADING PLAN (VERSION 9; 10 AND 11 HAVE THE SAME SLOPES)', 'big2') + text(700, 100, 'Heights from the finished first floor', 't');
  s += `${ring(full)} style="fill:#e4ecd6;stroke:#4d6b2e;stroke-width:1.6"/>${ring(3)} style="fill:#f2f5ea;stroke:#4d6b2e;stroke-width:1;stroke-dasharray:7 4"/>`;
  s += P.R(...g.cuts[0].slice(0, 1), -o - g.toe.n, g.cuts[0][2], -o, 'conc') + shell(P);
  const b = (x0, z0, x1, z1, f) => `<rect x="${P.X(x0)}" y="${P.Z(z0)}" width="${(x1 - x0) * 0.92}" height="${(z1 - z0) * 0.92}" style="fill:${f};stroke:#333;stroke-width:.8"/>`;
  for (const q of v9.stoneSteps) s += b(...q.box, q.type.startsWith('Paved') ? '#dcdcd8' : '#c9c7c1');
  for (const w of g.walls) s += w.x0 !== undefined ? b(w.x0, Math.min(w.from, w.to), w.x1, Math.max(w.from, w.to), '#8f9498') : b(Math.min(w.from, w.to), w.z0, Math.max(w.from, w.to), w.z1, '#8f9498');
  s += `<rect x="${P.X(-10)}" y="${P.Z(-10)}" width="${(W + 20) * 0.92}" height="${(D + 20) * 0.92}" style="fill:none;stroke:#2a62d6;stroke-width:2.4;stroke-dasharray:9 5"/>` + `<polyline points="${P.X(W + 10)},${P.Z(D + 10)} ${P.X(W + 170)},${P.Z(D + 170)}" style="fill:none;stroke:#2a62d6;stroke-width:2.4;stroke-dasharray:9 5"/>`;
  s += text(P.X(W + 100), P.Z(D + 186), 'Drain to daylight,', 'lb') + text(P.X(W + 100), P.Z(D + 202), 'clear of the bank', 'lb');
  const spot = (x, z, t, a = 'start') => `<circle cx="${P.X(x)}" cy="${P.Z(z)}" r="2.6" fill="#b3261e"/>` + text(P.X(x) + (a === 'end' ? -6 : 6), P.Z(z) - 6, t, 'lb', a);
  s += spot(445, -o - 1, '−12¾″').replace('/>', '/>') + spot(445, -o - BENCH.n, '−15¾″') + spot(445, -o - g.toe.n, '−41″, existing ground') + spot(430, D + o + BENCH.s, '−15¾″') + spot(430, D + o + g.toe.s, '−41″') + spot(-o - BENCH.w, 60, '−15¾″') + spot(W + o + g.toe.e, 100, '−41″') + spot(W + o + BENCH.e, 60, '−15¾″') + spot(-o - g.toe.w, 60, '−41″', 'end');
  s += text(P.X(240), P.Z(125), 'HOUSE', 'big2', 'middle') + text(P.X(300), P.Z(D + 44), 'Paved porch, −7″', 'lb') + leader(P.X(242), P.Z(-70), P.X(180), P.Z(-175), 'Cut for the crawl space door, −41″, 5′ wide', 'lb', 'end') + leader(P.X(330), P.Z(-128), P.X(372), P.Z(-175), 'Steps', 'lb') + leader(P.X(-125), P.Z(292), P.X(-150), P.Z(330), 'Steps to the drive', 'lb', 'end') + text(P.X(180), P.Z(D + o + 150), 'Bank, 1′ down in 3′', 'lb');
  s += dim(P.X(-o - g.toe.w), P.Z(D + 235), P.X(-o), P.Z(D + 235), ft(g.toe.w)) + dim(P.X(W + 160), P.Z(-o), P.X(W + 160), P.Z(-o - g.toe.n), ft(g.toe.n)) + dim(P.X(90), P.Z(D + o), P.X(90), P.Z(D + o + g.toe.s), ft(g.toe.s)) + text(P.X(-230), P.Z(-160), '↑ PLAN NORTH', 'h');
  // sections, 1″ = 40″ of house
  const k = 2.5, sec = (x0, flip, title, tx) => { const X = (d) => x0 + (flip ? -1 : 1) * d * k, Y = (y) => 842 - y * k; const R = (a, y0, c, y1, f) => `<rect x="${Math.min(X(a), X(c))}" y="${Y(y1)}" width="${Math.abs(c - a) * k}" height="${(y1 - y0) * k}" style="fill:${f};stroke:#333;stroke-width:.7"/>`;
    return { X, Y, R, base: text(tx, 800, title, 'big2'), house: R(-T - 4, FT - 8, 4, FT, C.conc) + R(-T, FT, 0, 8, C.block) + R(-24, -37 - 4, -T, -37, C.conc) + R(-24, -7, -T, -1.5, C.wood) + R(-24, -1.5, -T, 0, C.oak) + R(0, FT, F, 8, C.foam) }; };
  const poly = (Q, pts, f) => `<polygon points="${pts.map(([d, y]) => `${Q.X(d)},${Q.Y(y)}`).join(' ')}" style="fill:${f};stroke:none"/>`, pl = (Q, pts, st) => `<polyline points="${pts.map(([d, y]) => `${Q.X(d)},${Q.Y(y)}`).join(' ')}" style="fill:none;${st}"/>`;
  const drain = (Q) => pl(Q, [[0, WALL + 3], [0, FT], [4, FT], [4, FT - 8]], 'stroke:#111;stroke-width:2.4') + `<circle cx="${Q.X(8)}" cy="${Q.Y(FT - 5)}" r="5.6" style="fill:#fff;stroke:#2a62d6;stroke-width:2"/>`;
  const A = sec(200, false, '2. SOUTH SIDE, THROUGH THE PORCH', 120), bs = o + BENCH.s, ts = o + g.toe.s;
  s += A.base + poly(A, [[0, FT - 10], [0, -41], [ts + 20, -41], [ts + 20, FT - 10]], '#e6dfcd') + poly(A, [[0, -41], [0, WALL], [bs, -15.75], [ts, -41]], '#d3c39c') + A.house + drain(A) + A.R(o, -19.8, 77.75, -7, '#dcdcd8') + pl(A, [[77.75, -14.8], [bs, -15.75], [ts, -41], [ts + 20, -41]], 'stroke:#4d6b2e;stroke-width:2.4');
  s += text(A.X(24), A.Y(-11.6), 'Pavers on gravel', 'xs') + text(A.X(40), A.Y(-31), 'Fill, packed in 8″ layers', 'xs') + text(A.X(40), A.Y(-52), 'Existing soil', 'xs') + text(A.X(16), A.Y(-73), 'Footing drain in washed stone', 'xs') + leader(A.X(77.75), A.Y(-11), A.X(92), A.Y(6), 'One step, about 7½″', 'lb') + text(A.X(140), A.Y(-22), '1 in 3', 'lb');
  const B = sec(800, false, '3. NORTH SIDE, THROUGH THE CRAWL SPACE DOOR', 735), tn = o + g.toe.n;
  s += B.base + poly(B, [[0, FT - 10], [0, -41], [tn + 20, -41], [tn + 20, FT - 10]], '#e6dfcd') + poly(B, [[o, -41], [o, WALL + 4], [o + BENCH.n, -11.75], [tn, -37], [tn, -41]], '#b9bcbd') + B.house + drain(B) + B.R(-T, -36.5, o, -8.5, '#fff') + B.R(o - 1.5, -36.5, o, -8.5, '#33373a') + pl(B, [[o, -41], [tn + 20, -43]], 'stroke:#4d6b2e;stroke-width:2.4');
  s += text(B.X(30), B.Y(-28), 'Low stone wall each side', 'xs') + leader(B.X(o), B.Y(-20), B.X(30), B.Y(6), 'Door, 3′-0″ × 2′-4″', 'lb') + text(B.X(40), B.Y(-52), 'Gravel, falling away from the door, over a drain', 'xs');
  s += notes(1240, 130, ['#SHAPE OF THE GROUND', 'At the wall: 12″ below the top of the subfloor, about 28″ above the existing ground (assumed 4″ below the slab).', 'First few feet: falls 3″, so the porch and paths stay easy to use. Then a bank of 1 in 3, which can be mown.', 'It drops well over the 6″ in 10′ the code asks for.', '#FILL', 'About 120 cubic yards once packed, so order about 145 (10 to 12 truckloads). Clean, well-draining soil in 8″ layers, each packed; clay-rich soil for the top 8″ away from the wall. Strip the topsoil first and put it back on top.',
    '#WATERPROOFING, FROM THE BLOCK OUT', '1. Dig to the footing. Clean and patch the block; mortar cove where it meets the footing.', '2. 60-mil membrane from 3″ above the new ground, over the footing and down its side.', '3. The 3″ of foam (XPS below ground).', '4. Dimpled drainage board with filter fabric.', '5. 4″ perforated pipe beside the footing in washed stone, wrapped in fabric, falling ⅛″ per foot to daylight or a sump.', 'Let the inspector see it before the soil goes back. Fit the raised floor first: it braces the wall.',
    '#CRAWL SPACE DOOR', 'Stays at the existing ground in a cut 5′ wide, between two stone walls that follow the bank. No drop is over 30″, so no railing is needed.', '#TO CONFIRM', 'Existing ground levels all round, and where the drain can come out. The footing\'s size and depth. An engineer checks the block wall for about 24″ more soil outside than inside, and the stone walls. Local rules on moving soil.'], 58);
  return sheet('A4', 'Ground, waterproofing and drain', 'Not to scale: use the dimensions', s, 'VERSIONS 9, 10 AND 11');
}
await writePdf([
  make({ no: 'A1', stone: true, top: v9.palette.wainscot.height, H: v9.height, name: 'VERSION 9, 10 (BASE)' }),
  make({ no: 'A2', stone: false, top: v11.height, H: v11.height, name: 'VERSION 11, 10 (ABOVE)' }),
  roofSheet(),
  groundSheet(),
], fileURLToPath(new URL('./exterior-insulation.pdf', import.meta.url)), process.argv[2], 'asheet');
