// Printable drawings of version 11's raised floor and drains, drawn from the same numbers
// as the 3D model (rooms/crawl11.js, rooms/building11.js). Run: node drawings/make.mjs
// (needs Playwright); writes drawings/v11-raised-floor-and-drains.pdf, four 17 × 11 sheets.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import v11 from '../rooms/building11.js';
import { crawl as C, drains, layout as LO, RAISE, FLOOR2 } from '../rooms/crawl11.js';
const require = createRequire(import.meta.url);

const W = 480, D = 240.5, EXT = 7.625;
const ft = (v) => { const s = Math.round(Math.abs(v) * 8) / 8, f = Math.floor(s / 12), i = s - 12 * f, w = Math.floor(i), fr = { 0: '', 1: '⅛', 2: '¼', 3: '⅜', 4: '½', 5: '⅝', 6: '¾', 7: '⅞' }[Math.round((i - w) * 8)]; return f ? `${f}′-${w}${fr}″` : `${w || !fr ? w : ''}${fr}″`; };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const line = (x0, y0, x1, y1, c = 'm') => `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" class="${c}"/>`;
const rect = (x, y, w, h, c = 'm') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${c}"/>`;
const text = (x, y, s, c = 't', a = 'start', rot = 0) => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}>${esc(s)}</text>`;
const para = (x, y, lines, c = 't', lh = 15) => lines.map((s, i) => text(x, y + i * lh, s, s.startsWith('#') ? 'h' : c).replace('>#', '>')).join('');
const wrap = (s, n) => { const out = ['']; for (const w of s.split(' ')) { if ((out.at(-1) + ' ' + w).length > n) out.push(w); else out[out.length - 1] = (out.at(-1) + ' ' + w).trim(); } return out; };
const notes = (x, y, items, n = 62) => { let s = '', k = y; for (const it of items) { if (it.startsWith('#')) { k += 6; s += text(x, k, it.slice(1), 'h'); k += 17; } else { wrap(it, n).forEach((l, i) => { s += text(x + (i ? 10 : 0), k, (i || /^\d\./.test(it) ? '' : '• ') + l); k += 14; }); k += 3; } } return s; };
const dim = (x0, y0, x1, y1, s, off = -5) => { const v = Math.abs(x1 - x0) < 0.1, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, k = v ? [4, -4] : [4, 4];
  return line(x0, y0, x1, y1, 'd') + [[x0, y0], [x1, y1]].map(([x, y]) => line(x - 4, y + 4, x + 4, y - 4, 'd')).join('') + (v ? text(mx + off, my, s, 'dt', 'middle', -90) : text(mx, my + off, s, 'dt', 'middle')); };
const leader = (x0, y0, x1, y1, s, c = 't', a = 'start') => line(x0, y0, x1, y1, 'd') + `<circle cx="${x0}" cy="${y0}" r="2" fill="#333"/>` + text(x1 + (a === 'start' ? 4 : -4), y1 + 4, s, c, a);
const sheet = (no, title, scale, body) => `<svg viewBox="0 0 1700 1100"><rect width="1700" height="1100" fill="#fff"/>${rect(25, 25, 1650, 1050, 'b')}${body}
${rect(1255, 990, 420, 85, 'b')}${text(1270, 1012, '3088 DELPS · VERSION 11', 'h')}${text(1270, 1034, title, 'ti')}${text(1270, 1052, scale, 't')}${text(1270, 1067, 'PRELIMINARY: not for construction until engineered and approved', 'w')}${text(1655, 1040, no, 'no', 'end')}</svg>`;

// ---------- plan helpers: k = paper units (1/100″) per model inch ----------
const plan = (ox, oy, k) => ({ k, X: (x) => ox + x * k, Z: (z) => oy + z * k, R: (x0, z0, x1, z1, c) => rect(ox + x0 * k, oy + z0 * k, (x1 - x0) * k, (z1 - z0) * k, c) });
const shell = (P) => P.R(0, 0, W, D, 'wall') + P.R(EXT, EXT, W - EXT, D - EXT, 'in');
const joistXs = () => { const a = [C.x0 + 0.75, ...C.joist.extra, C.x1 - 0.75]; for (let x = C.joist.first; x < C.x1 - 3; x += C.joist.spacing) a.push(x); return a; };
const pipeClass = (r) => (r.id === 'H₂O' ? 'cold' : r.id.startsWith('Existing') ? 'old' : r.kind === 'vent' ? 'vent' : 'waste');
const widthOf = (r) => ({ 1.5: 2.2, 2: 3, 3: 4.6, 4: 6 }[r.size] ?? 2);
const pipePlan = (P, r, keep = () => true) => { const p = r.path.filter(keep); return p.length < 2 ? '' : `<polyline points="${p.map(([x, , z]) => `${P.X(x)},${P.Z(z)}`).join(' ')}" class="${pipeClass(r)}" stroke-width="${widthOf(r)}"/>`; };
const byId = Object.fromEntries(drains.map((r) => [r.id, r]));
const co = (x, y) => `<circle cx="${x}" cy="${y}" r="7" class="co"/>${text(x, y + 3.5, 'CO', 'cot', 'middle')}`;

// ---------- S1: floor framing ----------
const k1 = 25 / 12;
function S1() {
  const P = plan(120, 130, k1), H = C.hatch, T = 1.5; let s = text(120, 62, 'RAISED FIRST FLOOR: FRAMING PLAN', 'big') + shell(P);
  for (const z of [C.z0, C.z1 - T]) s += P.R(C.x0, z, C.x1, z + T, 'led');
  for (const x of joistXs()) { if (x > H.x0 && x < H.x1) { s += P.R(x - 0.75, C.z0 + T, x + 0.75, H.z0 - 3, 'j') + P.R(x - 0.75, H.z1 + 3, x + 0.75, C.z1 - T, 'j'); } else s += P.R(x - 0.75, C.z0 + T, x + 0.75, C.z1 - T, 'j'); }
  s += P.R(H.x0, H.z0 - 3, H.x1, H.z0, 'j') + P.R(H.x0, H.z1, H.x1, H.z1 + 3, 'j') + P.R(H.x0 - 3, C.z0 + T, H.x0 - 1.5, C.girders[0], 'j') + P.R(H.x1 + 1.5, C.z0 + T, H.x1 + 3, C.girders[0], 'j');
  s += P.R(H.x0, H.z0, H.x1, H.z1, 'hatch') + text(P.X(58), P.Z(57), 'ACCESS', 'xs', 'middle') + text(P.X(58), P.Z(62), 'HATCH', 'xs', 'middle') + text(P.X(58), P.Z(67), '30½″ × 26″', 'xs', 'middle');
  C.girders.forEach((z, i) => { s += P.R(C.x0, z - 1.75, C.x1, z + 1.75, 'g'); for (const x of C.posts.xs) s += P.R(x - 6, z - 6, x + 6, z + 6, 'pier') + P.R(x - 1.75, z - 1.75, x + 1.75, z + 1.75, 'post'); s += text(P.X(W) + 34, P.Z(z) + 4, `BEAM ${'AB'[i]}`, 'h'); });
  const d = C.drop; s += P.R(d.x - 12, d.z - 12, d.x + 12, d.z + 12, 'cut') + leader(P.X(d.x + 8), P.Z(d.z + 8), P.X(d.x + 30), P.Z(D + 18), '24″ × 24″ opening in slab for sewer tie-in, centred 20′-0″ from the west end');
  s += P.R(222, -1.6, 258, 0, 'g') + leader(P.X(240), P.Z(-1), P.X(262), P.Z(-13), 'Exterior access door 3′-0″ × 1′-10″');
  // dimensions
  const xs = C.posts.xs; for (let i = 0; i < 7; i++) s += dim(P.X(xs[i]), P.Z(D) + 72, P.X(xs[i + 1]), P.Z(D) + 72, ft(xs[1] - xs[0]));
  s += dim(P.X(0), P.Z(D) + 72, P.X(xs[0]), P.Z(D) + 72, '') + text(P.X(3), P.Z(D) + 90, ft(xs[0]), 'dt', 'middle') + dim(P.X(0), P.Z(D) + 104, P.X(W), P.Z(D) + 104, '40′-0″');
  s += [[0, C.z0, ''], [C.z0, C.girders[0], ft(C.girders[0] - C.z0)], [C.girders[0], C.girders[1], ft(C.girders[1] - C.girders[0])], [C.girders[1], C.z1, ft(C.z1 - C.girders[1])]].filter((q) => q[2]).map(([a, b, t]) => dim(P.X(0) - 24, P.Z(a), P.X(0) - 24, P.Z(b), t)).join('') + dim(P.X(0) - 52, P.Z(0), P.X(0) - 52, P.Z(D), '20′-0½″');
  s += leader(P.X(330), P.Z(118), P.X(345), P.Z(118), '2×6 joists @ 16″ o.c.', 'lb') + text(P.X(438), P.Z(D) + 24, '↑ PLAN NORTH', 'h', 'middle');
  s += notes(1240, 70, ['#FLOOR', `Finished floor ${RAISE}″ above the existing slab.`, 'Total floor depth 7″: ¾″ oak, ¾″ T&G subfloor, 5½″ joists and beams (flush).', `Clear height under the framing: ${ft(RAISE - 7)}.`,
    '#MEMBERS (Douglas fir-larch No. 2)', 'Joists: 2×6 at 16″ o.c., 6′-3″ spans, in LUS26 or equal hangers. 46% stressed.', `Beams A and B: 4×6, posts at ${ft(xs[1] - xs[0])}. 79% stressed. Splice over posts only.`, 'Ledgers: pressure-treated 2×6, ⅝″ anchors at 32″ o.c. in grouted cells.', `Posts: 16 pressure-treated 4×4 on 12″ × 12″ × 8″ piers, about 2,000 lb each.`, 'Design loads: 40 psf live, 20 psf dead.',
    '#WHY THIS LAYOUT', 'One beam line overstresses 2×6 joists (104%). 2×4 joists would save 2″ more but sit at 99%, with a springy floor.', 'Nothing above bears on this floor: the second floor spans wall to wall.',
    '#SLAB', 'Core the slab at several posts. Needs 3½″ of sound concrete; soil pressure is then about 800 psf. Otherwise pour 16″ × 16″ × 12″ footings.', '10-mil vapour barrier, sealed to the walls.',
    '#CRAWL SPACE', 'Unvented and conditioned: insulate the block walls (R-15 continuous), supply air at 1 cfm per 50 sq ft (16 cfm). Keeps the drains from freezing.', '23″ is enough to crawl and work on pipe, but not for a furnace or water heater (they need a 30″ high passage).',
    '#WALLS', 'Raise the block walls 30″ (three courses, a 4″ course and a sill) to keep 9′-0″ ceilings. New bond beam at the top. Engineer to design.'], 60);
  // section, looking west, 1/2″ = 1′
  const k = 50 / 12, ox = 150, oy = 850, X = (z) => ox + z * k, Y = (y) => oy - y * k; // z across, y up
  const R = (z0, y0, z1, y1, c) => rect(X(z0), Y(y1), (z1 - z0) * k, (y1 - y0) * k, c);
  let q = text(120, 772, 'SECTION THROUGH THE CRAWL SPACE, LOOKING WEST', 'big2') + text(560, 772, '½″ = 1′-0″', 't');
  q += line(X(-20), Y(-34), X(0), Y(-34), 'e') + line(X(D), Y(-34), X(D + 108), Y(-34), 'e');
  q += R(0, -44, EXT, 9, 'wall') + R(D - EXT, -44, D, 9, 'wall') + R(EXT, -34, D - EXT, -30, 'conc');
  q += R(EXT, -0.75, D - EXT, 0, 'oak') + R(EXT, -1.5, D - EXT, -0.75, 'ply') + R(EXT, -7, D - EXT, -1.5, 'jside') + R(EXT, -7, EXT + 1.5, -1.5, 'led') + R(D - EXT - 1.5, -7, D - EXT, -1.5, 'led');
  for (const z of C.girders) q += R(z - 1.75, -7, z + 1.75, -1.5, 'g') + R(z - 1.75, -22, z + 1.75, -7, 'post') + R(z - 6, -30, z + 6, -22, 'pier');
  q += [0, 1, 2, 3].map((i) => R(D + (i ? 54 + 11 * (i - 1) : 0), -34, D + 54 + 11 * i, -7 - 6.75 * i, 'step')).join('');
  const t = byId['Bath 1 main'].path; q += `<polyline points="${X(30)},${Y(t[0][1])} ${X(212)},${Y(t[1][1])}" class="waste" stroke-width="${3.5 * k}" opacity=".55"/><polyline points="${X(212)},${Y(-15.6)} ${X(212)},${Y(-41)}" class="waste" stroke-width="${4.5 * k}" opacity=".55"/>`;
  q += dim(X(120), Y(-30), X(120), Y(0), '30″', -6) + dim(X(140), Y(-30), X(140), Y(-7), '23″ clear', -6) + dim(X(-8), Y(-34), X(-8), Y(0), '34″ ±', -6);
  q += text(X(48), Y(-21), '3″ drain, ¼″ per foot', 'lb') + text(X(EXT + 50), Y(3), 'FINISHED FIRST FLOOR 0′-0″', 'lb') + text(X(56), Y(-33.2), 'EXISTING SLAB −30″', 'xs') + text(X(D + 10), Y(-4), 'Porch 7″ below sill; 4 risers of 6¾″', 't') + text(X(D + 4), Y(-37.5), 'Ground (assumed)', 'xs');
  return sheet('S1', 'Raised floor framing', 'Plan ¼″ = 1′-0″ on 17 × 11 paper', s + q);
}

// ---------- P1: drains in the crawl space ----------
function P1() {
  const P = plan(120, 130, k1); let s = text(120, 62, 'CRAWL SPACE: DRAIN PLAN', 'big') + shell(P);
  for (const z of C.girders) { s += P.R(C.x0, z - 1.75, C.x1, z + 1.75, 'ghost'); for (const x of C.posts.xs) s += P.R(x - 6, z - 6, x + 6, z + 6, 'ghost'); }
  for (const w of v11.walls.filter((w) => !w.exterior)) s += P.R(w.x0, w.z0, w.x1, w.z1, 'ghost');
  s += P.R(C.drop.x - 12, C.drop.z - 12, C.drop.x + 12, C.drop.z + 12, 'cut');
  const under = (p) => p[1] < 1;
  for (const r of drains.filter((r) => r.kind !== 'vent')) s += pipePlan(P, r, under);
  const e = byId['Existing sewer'].path; s += text(P.X(247), P.Z(D + 62), 'Existing sewer', 'old1') + text(P.X(247), P.Z(D + 69), 'locate and camera first', 'xs');
  s += co(P.X(240), P.Z(336.5) > 990 ? 985 : P.Z(336.5)) + text(P.X(247), P.Z(338), 'Two-way cleanout at grade', 't');
  s += co(P.X(100), P.Z(30) - 11) + co(P.X(100) - 12, P.Z(212) + 8) + co(P.X(230.4) - 16, P.Z(226)) + co(P.X(240) + 15, P.Z(205)) + co(P.X(462) + 9, P.Z(212) + 10);
  s += leader(P.X(133), P.Z(25.6), P.X(178), P.Z(22), 'Shower 2″') + leader(P.X(116.5), P.Z(58.7), P.X(178), P.Z(52), 'Toilet 3″') + leader(P.X(102), P.Z(87.5), P.X(60), P.Z(98), 'Vanity 2″', 't', 'end') + leader(P.X(462), P.Z(127.6), P.X(440), P.Z(112), 'Kitchen sink + dishwasher 2″', 't', 'end') + leader(P.X(230.4), P.Z(229.5), P.X(196), P.Z(D + 11), 'Stack 3″ from bath 2 + laundry', 't', 'end');
  s += text(P.X(103), P.Z(128), '3″ at ¼″/ft →', 'g1', 'start', 90) + text(P.X(165), P.Z(208), '3″ at ¼″/ft →', 'g1', 'middle') + text(P.X(350), P.Z(208), '← 2″ at ¼″/ft', 'g1', 'middle') + text(P.X(252), P.Z(196), '4″ down', 'g1');
  // depths below the finished floor (pipe centre)
  const tag = (x, z, y, dx = 6, dy = -8) => `<g>${rect(P.X(x) + dx, P.Z(z) + dy - 11, 44, 14, 'tagb')}${text(P.X(x) + dx + 22, P.Z(z) + dy, `−${ft(y)}`, 'tg', 'middle')}</g>`;
  s += tag(100, 30, 8.93, -52, 10) + tag(100, 212, -LO.trunkA[1][1], 8, -14) + tag(230.4, 212, -LO.trunkA[2][1], -56, -16) + tag(462, 160, 9.2, -54) + tag(462, 212, -LO.kitchen[1][1], -52, -14) + tag(248, 212, -LO.kitchen[2][1], 40, 22);
  s += dim(P.X(0), P.Z(D) + 62, P.X(240), P.Z(D) + 62, '20′-0″') + dim(P.X(240), P.Z(D) + 62, P.X(W), P.Z(D) + 62, '20′-0″') + dim(P.X(0), P.Z(0) - 18, P.X(100), P.Z(0) - 18, ft(100)) + dim(P.X(462), P.Z(0) - 18, P.X(W), P.Z(0) - 18, '18″') + dim(P.X(0) - 24, P.Z(212), P.X(0) - 24, P.Z(D), ft(D - 212));
  s += notes(1240, 70, ['#HOW IT DRAINS', 'Bath 1 (first floor) drops into a 3″ main under its wet wall. The main runs south, then east along the south side.', 'Bath 2 and the laundry come down one 3″ stack on the south wall, 10″ from the sewer line.', 'The kitchen has its own 2″ line.', 'All three meet over one 24″ square opening in the slab, 20″ inside the south wall, and go down as a 4″ pipe to the existing sewer.',
    '#RULES USED', 'All pipe Schedule 40 PVC at ¼″ per foot. Hang it every 4′ from the joists.', 'Pipe stays along the edges so the middle of the crawl space stays open. At least 12″ clear under every pipe.', 'Numbers in boxes: pipe centre below the finished floor.', 'No joist, beam or post is cut by a drain.', 'CO: cleanout.',
    '#BEFORE ANY PIPE GOES IN', 'Open the slab at the sewer, measure the pipe depth, size and slope, and run a camera to the street or tank.', 'If it is a septic system: in Pennsylvania a 3-bedroom house is sized at 400 gallons a day. Have the township Sewage Enforcement Officer confirm the tank and field.', 'If the pipe is not at 20′-0″ or is not under the slab, only the short 4″ drop moves.', 'Pressure-test the drains before the subfloor goes down.'], 60);
  const rows = [['Fixture', 'Trap', 'Drain', 'Units'], ['Bath 1 shower', '2″', '2″', '2'], ['Bath 1 toilet', 'built in', '3″', '3'], ['Bath 1 vanity', '1½″', '2″', '1'], ['Bath 2 tub + shower', '2″', '2″', '2'], ['Bath 2 toilet', 'built in', '3″', '3'], ['Bath 2 vanity', '1½″', '1½″', '1'], ['Washer', '2″', '2″', '2'], ['Kitchen sink + dishwasher', '1½″', '2″', '2'], ['Total, counted one by one', '', '4″', '16']];
  let q = ''; rows.forEach((r, i) => { const y = 750 + i * 17; q += [130, 330, 410, 490].map((x, j) => text(x, y, r[j], i === 0 || i === 9 ? 'h' : 't')).join('') + line(125, y + 5, 540, y + 5, 'd'); });
  q += text(130, 938, 'Limits at ¼″ per foot: 3″ carries 42 units, 4″ carries 216.', 't');
  return sheet('P1', 'Crawl space drain plan', '¼″ = 1′-0″ on 17 × 11 paper', s + q);
}

// ---------- P2: each bathroom ----------
function P2() {
  const k = 50 / 12; let s = '';
  const fx = (P, list) => list.map((f) => { const sw = !f.facing || ['north', 'south'].includes(f.facing), w = sw ? f.width : f.depth, d = sw ? f.depth : f.width; return P.R(f.x, f.z, f.x + w, f.z + d, 'fx'); }).join('');
  const pick = (F, ids) => F.filter((f) => ids.includes(f.id));
  // bath 1
  { const ox = 230 - 100 * k, oy = 160, P = plan(ox, oy, k);
    s += text(110, 70, 'BATH 1 (FIRST FLOOR)', 'big') + text(110, 92, 'Pipes below the floor, in the crawl space', 't');
    s += P.R(96, 0, 166, EXT, 'wall') + P.R(100, EXT, 104.5, 101, 'wet') + P.R(161, EXT, 165.5, 101, 'w2') + P.R(100, 101, 165.5, 105.5, 'w2') + P.R(161, 62, 165.5, 90, 'in') + P.R(129, 101, 157, 105.5, 'in');
    s += fx(P, pick(v11.fixtures, ['Shower (bath 1)', 'Toilet (bath 1)', 'Vanity (bath 1)']));
    for (const x of joistXs().filter((x) => x > 96 && x < 166)) s += line(P.X(x), P.Z(EXT), P.X(x), P.Z(112), 'jl');
    for (const r of drains.filter((r) => /^Bath 1/.test(r.id) && r.kind !== 'vent')) s += pipePlan(P, r, (p) => p[2] < 125);
    s += line(P.X(100), P.Z(87.5), P.X(100), P.Z(124), 'waste" stroke-width="4.6');
    for (const z of [25.6, 58.7, 87.5]) s += `<circle cx="${P.X(102.25)}" cy="${P.Z(z)}" r="6" class="vd"/>`;
    s += text(P.X(132), P.Z(17), 'Shower', 'lb', 'middle') + text(P.X(121), P.Z(54), 'Toilet', 'lb', 'middle') + text(P.X(117), P.Z(95), 'Vanity', 'lb', 'middle') + text(P.X(133), P.Z(30.5), '2″', 'g1', 'middle') + text(P.X(111), P.Z(65), '3″', 'g1', 'middle') + text(P.X(103), P.Z(118), '3″ main south to sewer ↓', 'g1');
    s += dim(P.X(104.5), P.Z(-7), P.X(161), P.Z(-7), ft(56.5)) + dim(P.X(174), P.Z(EXT), P.X(174), P.Z(25.6), ft(18)) + dim(P.X(174), P.Z(25.6), P.X(174), P.Z(58.7), ft(33.125)) + dim(P.X(174), P.Z(58.7), P.X(174), P.Z(87.5), ft(28.75)) + dim(P.X(174), P.Z(87.5), P.X(174), P.Z(101), ft(13.5));
    s += dim(P.X(104.5), P.Z(110), P.X(116.5), P.Z(110), '12″', 13) + dim(P.X(104.5), P.Z(-1.2), P.X(132.75), P.Z(-1.2), ft(28.25)) + text(P.X(94), P.Z(50), 'WET WALL', 'lb', 'middle', -90); }
  s += notes(90, 720, ['#BATH 1', 'All three fixtures sit on or drain to one wet wall (the closet wall), with the 3″ main directly under it.', 'Each fixture has its own 1½″ vent, up inside that wall. They join 3′-10″ above the floor into one 2″ vent, which crosses under the second floor to the hall wall and out through the roof at 3″.', 'Toilet: flange 12″ off the wall, 15″ clear each side of centre. It moved 1¼″ south and the vanity is 27″ wide (was 28″) to give that.', 'Shower: 2″ trap, 2′-7″ to its vent (8′ allowed).'], 70);
  // bath 2 and the laundry
  { const ox = 760 - 165 * k, oy = 140 - 49 * k, P = plan(ox, oy, k), F = v11.upper.fixtures;
    s += text(700, 70, 'BATH 2 AND LAUNDRY (SECOND FLOOR)', 'big') + text(700, 92, 'Pipes between the second-floor joists', 't');
    s += P.R(165, 49.6, 250.5, 54.1, 'w2') + P.R(165, 49.6, 169.5, 234, 'w2') + P.R(246, 49.6, 250.5, 234, 'w2') + P.R(165, 140, 250.5, 144.5, 'wet') + P.R(160, 234, 256, D, 'wall') + P.R(165, 100, 169.5, 128, 'in') + P.R(165, 160, 169.5, 188, 'in');
    s += fx(P, pick(F, ['Tub (bath 2)', 'Toilet (bath 2)', 'Vanity (bath 2)', 'Washer & dryer', 'Plumbing chase (laundry)'].concat()));
    for (let x = 8.375 + 12 * 13; x < 250; x += 12) if (x > 165) s += line(P.X(x), P.Z(54), P.X(x), P.Z(232), 'jl');
    for (const r of drains.filter((r) => /^Bath 2 (toilet|tub|tub line|vanity)$/.test(r.id) || r.id === 'Washer')) s += pipePlan(P, r);
    const v = byId['Bath 2 vent'].path; s += `<polyline points="${v.slice(1).map(([x, , z]) => `${P.X(x)},${P.Z(z)}`).join(' ')}" class="vent" stroke-width="2.4" stroke-dasharray="7 4"/>`;
    s += `<circle cx="${P.X(230.4)}" cy="${P.Z(229.5)}" r="9" class="stk"/><circle cx="${P.X(226.8)}" cy="${P.Z(142.25)}" r="5" class="vd"/><circle cx="${P.X(230.4)}" cy="${P.Z(142.25)}" r="5" class="vd"/>`;
    s += text(P.X(208), P.Z(66), 'Tub', 'lb', 'middle') + text(P.X(194), P.Z(131), 'Vanity', 'lb', 'middle') + text(P.X(234.5), P.Z(121), 'Toilet', 'lb') + text(P.X(196), P.Z(220), 'Washer / dryer', 'lb', 'middle') + text(P.X(222), P.Z(100), '2″', 'g1', 'middle') + text(P.X(236), P.Z(180), '3″ in one joist bay ↓', 'g1', 'start', 90) + text(P.X(205), P.Z(150), '1½″ in the wet wall', 'g1', 'middle');
    s += dim(P.X(258), P.Z(54.1), P.X(258), P.Z(69), ft(14.9)) + dim(P.X(258), P.Z(69), P.X(258), P.Z(128), ft(59)) + dim(P.X(258), P.Z(128), P.X(258), P.Z(140), '12″') + dim(P.X(258), P.Z(140), P.X(258), P.Z(229.5), ft(89.5)) + dim(P.X(169.5), P.Z(47.5), P.X(233), P.Z(47.5), ft(63.5)) + dim(P.X(233), P.Z(47.5), P.X(246), P.Z(47.5), '13″') + dim(P.X(230.4), P.Z(108), P.X(246), P.Z(108), '15⅝″');
    s += leader(P.X(232), P.Z(231), P.X(263), P.Z(244), '3″ stack, down to the crawl space'); }
  s += notes(1240, 130, ['#BATH 2', 'The toilet moved from the east wall to the south (wet) wall beside the vanity, and the tub moved 3″ west with a 3″ tiled ledge at its end.', 'That puts the toilet, the tub drain and the stack in the same space between two joists, so no second-floor joist is drilled or notched. Those joists are already 94% stressed under tile.', 'Tub: 2″ trap in the joist space, 6′-4″ to its vent (8′ allowed).', 'The vanity drain comes down as a 2″ pipe that also vents the tub (a wet vent).', 'Toilet centre is 15⅝″ off the east wall, with 28″ clear in front.',
    '#LAUNDRY', '2″ standpipe and trap in the chase beside the washer. It joins the stack above bath 2, so the stack vent serves it.', 'Put a drain pan under the washer, piped to the standpipe or fitted with a leak shut-off.',
    '#VENTS (orange)', 'Bath 2\'s vent runs inside the walls to the stack vent: one hole in the roof for both rooms.', 'Two vents go through the roof in all, both 3″, ending 12″ or more above it.',
    '#STACK', 'Boxed in a 10″ × 7⅜″ chase on the first floor\'s south wall, between the front door and the slider. Wrapped in mineral wool for noise.',
    '#KEY', 'Green: drains. Orange: vents. Thin grey: joists.'], 60);
  return sheet('P2', 'Bathroom drain layouts', '½″ = 1′-0″ on 17 × 11 paper', s);
}

// ---------- P3: riser diagram ----------
function P3() {
  const k = 1.75, iso = ([x, y, z]) => [175 + (x + z * 0.55) * k, 730 - (y + (D - z) * 0.42) * k * 1.0 + 0]; // oblique view from the south-east
  const pl = (pts, c, w = 1, extra = '') => `<polyline points="${pts.map((p) => iso(p).map((v) => v.toFixed(1)).join(',')).join(' ')}" class="${c}" stroke-width="${w}" ${extra}/>`;
  const level = (y, name, x1 = W) => pl([[0, y, 0], [x1, y, 0], [x1, y, D], [0, y, D], [0, y, 0]], 'lev') + text(iso([0, y, 0])[0] - 8, iso([0, y, 0])[1] + 4, name, 'lb', 'end');
  let s = text(90, 62, 'DRAIN AND VENT RISER DIAGRAM', 'big') + text(90, 84, 'Drawn from the pipe model. Not to scale.', 't');
  s += level(-RAISE, 'Slab') + level(0, '1st floor') + level(FLOOR2, '2nd floor', 250.5);
  for (const r of drains.filter((r) => r.id !== 'H₂O')) s += pl(r.path, pipeClass(r), widthOf(r), 'stroke-linejoin="round"');
  const L = (p, dx, dy, t, a = 'start') => { const [x, y] = iso(p); return leader(x, y, x + dx, y + dy, t, 'lb', a); };
  s += L([132.75, 0, 25.6], 40, -34, 'Bath 1 shower 2″') + L([116.5, -2, 58.7], 62, -14, 'Bath 1 toilet 3″') + L([102.25, 12, 87.5], -60, 30, 'Bath 1 vanity 2″', 'end') + L([100, -11, 130], -60, 34, '3″ main', 'end') + L([240, -40, 212], -70, 60, '4″ to existing sewer', 'end') + L([240, -49, 270], 60, -20, 'Existing sewer') + L([240, -34, 336.5], 40, 10, 'Cleanout at grade');
  s += L([462, 6, 127.6], 30, -40, 'Kitchen sink 2″ (air admittance valve)') + L([350, -12.6, 212], 20, 50, '2″ kitchen line') + L([230.4, 50, 229.5], 40, 14, '3″ stack') + L([230.4, 118, 128], -60, 34, 'Bath 2 toilet 3″', 'end') + L([233, 118, 69], -40, -44, 'Bath 2 tub 2″', 'end') + L([196, 139.4, 142.25], -50, -20, 'Bath 2 vanity 1½″', 'end') + L([226, 150, 229.5], 60, -8, 'Washer standpipe 2″') + L([248.25, 168.5, 190], 50, -20, 'Bath 2 vent 2″') + L([230.4, 225, 229.5], 40, -10, '3″ stack vent through roof') + L([120.25, 230, 110], -60, -10, 'Bath 1 vent 2″, 3″ at roof', 'end') + L([102.25, 40, 40], -60, -16, 'Bath 1 vents 1½″', 'end');
  s += notes(1290, 130, ['#ORDER OF WORK', '1. Find the sewer: open the slab 24″ × 24″ at 20′-0″ from the west wall, 20″ inside the south wall. Measure and camera it.', '2. Engineer signs off the block wall extension, ledgers, anchors and post bearing.', '3. Set the slab vapour barrier, piers, posts, beams and joists.', '4. Hang the crawl space drains from the joists, working back from the sewer at ¼″ per foot. Water-test them and have them inspected.', '5. Lay the subfloor.', '6. Frame the walls, run the stack and vents, test again, then close the walls.',
    '#IF THE SEWER IS HIGH', `The 4″ drop leaves the crawl space at ${ft(-LO.main[1][1])} below the finished floor, about ${ft(RAISE + LO.main[1][1])} above the slab, so any pipe below the slab can be reached by gravity.`,
    '#CODE BASIS', 'International Residential Code, chapters 3, 5 and 25–32, as Pennsylvania adopts it. The local inspector has the final say, including on the air admittance valve and the wet vent.'], 54);
  return sheet('P3', 'Riser diagram', 'Not to scale', s);
}

const css = `@page{size:17in 11in;margin:0}body{margin:0}svg{width:17in;height:11in;display:block;page-break-after:always;font-family:'Helvetica Neue',Arial,sans-serif}svg:last-child{page-break-after:auto}
line,rect,polyline{fill:none;stroke:#222;stroke-width:1;vector-effect:none}.b{stroke-width:1.6}.wall{fill:#c9ccd0;stroke-width:1.4}.in{fill:#fff;stroke-width:.8}.w2{fill:#eceef0;stroke-width:.8}.wet{fill:#cfe3f5;stroke-width:1}
.j{fill:#f0dfc2;stroke:#8a6a3a;stroke-width:.6}.jl{stroke:#b9b9b9;stroke-width:1.6}.jside{fill:#f6ead4;stroke:#8a6a3a;stroke-width:.6}.led{fill:#cfcb97;stroke:#6b6a35;stroke-width:.6}.g{fill:#d9a968;stroke:#6b4a1e;stroke-width:.9}.pier{fill:#dcdcd8;stroke:#555;stroke-width:.8}.post{fill:#8a5a2b;stroke:#3d2712;stroke-width:.7}.conc{fill:#d5d5d1}.oak{fill:#c9a97c;stroke-width:.4}.ply{fill:#e6d3ae;stroke-width:.4}.step{fill:#e7e3dd;stroke-width:.7}
.hatch{fill:#fff;stroke-dasharray:4 3}.cut{stroke:#b3261e;stroke-width:1.6;stroke-dasharray:6 4}.ghost{stroke:#bbb;stroke-width:.7}.fx{fill:#fff;stroke:#444;stroke-width:1}.lev{stroke:#b5bcc4;stroke-width:1;stroke-dasharray:5 4}.e{stroke-width:2;stroke:#5a7a3a}
.waste{stroke:#2f8f57;stroke-linecap:round}.vent{stroke:#e09a2b;stroke-linecap:round}.old{stroke:#8a5a3a}.cold{stroke:#2a62d6}.waste,.vent,.old,.cold{stroke-width:attr(stroke-width)}
.vd{fill:#e09a2b;stroke:#8a5a10}.stk{fill:#2f8f57;stroke:#14532d}.co{fill:#fff;stroke:#14532d;stroke-width:1.4}.cot{font-size:7.5px;font-weight:700;fill:#14532d}.tagb{fill:#fff;stroke:#14532d;stroke-width:.8}.tg{font-size:10px;fill:#14532d;font-weight:600}
.d{stroke:#555;stroke-width:.7}.t{font-size:11.5px;fill:#222}.dt{font-size:11.5px;fill:#222}.xs{font-size:9px;fill:#333}.lb{font-size:12px;font-weight:600;fill:#222}.g1{font-size:11.5px;font-weight:700;fill:#1d6b3e}.old1{font-size:12px;font-weight:700;fill:#8a5a3a}.h{font-size:12.5px;font-weight:700;fill:#111}.ti{font-size:17px;font-weight:700}.big{font-size:20px;font-weight:700}.big2{font-size:15px;font-weight:700}.no{font-size:34px;font-weight:800}.w{font-size:10px;fill:#b3261e;font-weight:700}`.replace('.waste,.vent,.old,.cold{stroke-width:attr(stroke-width)}', '');
// (a class's stroke-width would beat the attribute, so give the pipes theirs inline)
const html = `<!DOCTYPE html><meta charset="utf-8"><style>${css}</style>${[S1(), P1(), P2(), P3()].join('')}`.replace(/(<polyline|<line)([^>]*class="(?:waste|vent|old|cold)")([^>]*?)stroke-width="([\d.]+)"/g, '$1$2$3style="stroke-width:$4"');
const { chromium } = require('playwright');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1632, height: 1056 } });
await p.setContent(html);
await p.pdf({ path: fileURLToPath(new URL('./v11-raised-floor-and-drains.pdf', import.meta.url)), width: '17in', height: '11in', printBackground: true });
if (process.argv[2]) for (const [i, el] of (await p.$$('svg')).entries()) await el.screenshot({ path: `${process.argv[2]}/sheet${i + 1}.png` });
await b.close();
