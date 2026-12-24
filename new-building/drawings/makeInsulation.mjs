// Printable wall sections for the rigid insulation outside the block (versions 9, 10 and 11),
// from the numbers in rooms/exteriorFoam.js. Run: node drawings/makeInsulation.mjs (needs
// Playwright); writes drawings/exterior-insulation.pdf, three 17 × 11 sheets.
import { fileURLToPath } from 'node:url';
import v9 from '../rooms/building9.js';
import v11 from '../rooms/building11.js';
import { FLOOR2, RAISE } from '../rooms/crawl9.js';
import { FOAM, OUT_SIDING, OUT_STONE } from '../rooms/exteriorFoam.js';
import { text, notes, dim, leader, sheet, writePdf } from './lib.mjs';

const C = { block: '#c9ccd0', foam: '#bcd6e8', xps: '#e8c3cf', fur: '#e2bd84', board: '#b9bbb8', stone: '#8f9498', siding: '#e9e7e0', wood: '#f0dfc2', dry: '#eeeeea', metal: '#4a4d50', win: '#33373a', soil: '#d9cfb8', conc: '#d5d5d1', oak: '#c9a97c' };
const T = 7.625, F = FOAM.depth, S = F + FOAM.furring, G = v9.grade;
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
  s += A.r(0, -66, 16, G, C.soil, 'none') + A.r(-T, -66, 0, 10, C.block) + A.r(-24, G, -T, -RAISE, C.conc);
  s += A.r(0, -66, F, G + 12, C.xps) + A.r(0, G, F, G + FOAM.base, '#fff', '#b3261e', 1.3) + A.r(0, G + 12, F, 10, C.foam) + A.r(F, G - 2, F + 0.75, G + FOAM.base, C.metal) + face(A, G + FOAM.base, 10);
  s += A.r(-24, -7, -T, -1.5, C.wood) + A.r(-T - 1.5, -7, -T, -1.5, '#cfcb97') + A.r(-24, -1.5, -T, -0.75, C.wood) + A.r(-24, -0.75, -T, 0, C.oak);
  s += A.L(-15, F / 2, 60, -2, '3″ rigid foam') + A.L(-8, S - 0.4, 54, -8, '1×4 furring at 16″') + A.L(-20, out - 0.4, 40, 24, faceName) + (o.stone ? '' : A.L(3, S + 0.4, 44, -10, 'Level 1×4 strips at 24″')) + A.L(G + 3, 1.5, 60, -10, 'Removable strip and metal cover, 6″') + A.L(G + 9, 1.5, 60, -8, 'XPS from here down') + A.L(-60, 1.5, 60, 4, 'Foam 2′ below ground, or to the footing');
  s += text(A.X(-23), A.Y(-9.5), 'Joists on ledger', 'xs') + text(A.X(-23), A.Y(-39.6), 'Existing slab', 'xs') + text(A.X(-T / 2) + 4, A.Y(-20), 'BLOCK', 'xs', 'middle', -90) + text(A.X(8.6), A.Y(G - 3), 'Ground', 'xs') + text(A.X(-23), A.Y(-25), 'CRAWL SPACE', 'xs');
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
  s += notes(1240, 130, ['#LAYERS, FROM THE BLOCK OUT', '1. Fluid-applied coating on the clean block: waterproof and airtight. Patch and tie it into every opening.', '2. Rigid foam, 3″ in two 1½″ layers, seams staggered, outer seams taped. Foil-faced polyiso, about R-17. XPS from 12″ above the ground down.', '3. Vertical 1×4 pressure-treated furring at 16″, screwed through the foam into the block. The ¾″ gap drains and dries the wall. Insect screen at the bottom and top.',
    ...(o.stone ? ['4. ½″ cement board, water barrier, lath and scratch coat as the stone maker asks, then thin veneer of 15 lb per sq ft or less.'] : ['4. Level 1×4 strips at 24″, screwed to the vertical ones: vertical siding needs them to nail to. The gap behind still drains.', '5. Siding on the level strips.']),
    '#OPENINGS', 'Windows sit at the block\'s outside edge so the foam laps the frame. Line the opening with a treated wood or metal box out to the face, flashed at the head and sill.', 'Doors stay where they are; their frames extend out the same way.', '#INSIDE', 'The block stays bare or painted: no foam and no plastic sheeting inside. No floor space is lost.', '#TERMITES', 'The 6″ strip above the ground lifts off, so the block can be checked. Fill the cells at the ground line.',
    '#ENGINEER OR SUPPLIER TO CONFIRM', `Screw size and spacing through 3″ of foam for the ${o.stone ? 'stone\'s' : 'siding\'s'} weight${o.stone ? ', and whether a steel angle is needed at the base' : ''}. How deep the footing goes. Insulation level with the local inspector.`], 58);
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
await writePdf([
  make({ no: 'A1', stone: true, top: v9.palette.wainscot.height, H: v9.height, name: 'VERSION 9, 10 (BASE)' }),
  make({ no: 'A2', stone: false, top: v11.height, H: v11.height, name: 'VERSION 11, 10 (ABOVE)' }),
  roofSheet(),
], fileURLToPath(new URL('./exterior-insulation.pdf', import.meta.url)), process.argv[2], 'asheet');
