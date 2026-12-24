// Printable drawings of the raised floor and drains versions 9 and 10 share, drawn from the
// same numbers as the 3D models (rooms/crawl9.js). Run: node drawings/make9.mjs (needs
// Playwright); writes drawings/v9-v10-raised-floor-and-drains.pdf, four 17 × 11 sheets.
import { fileURLToPath } from 'node:url';
import v9 from '../rooms/building9.js';
import { crawl as C, layout as LO, RAISE, FLOOR2 } from '../rooms/crawl9.js';
import { W, D, EXT, ft, line, text, notes, dim, leader, sheet, plan, shell, rect, joistXs, pipeClass, widthOf, pipePlan, co, S1, writePdf } from './lib.mjs';
const drains = v9.plumbing, byId = Object.fromEntries(drains.map((r) => [r.id, r])), k1 = 25 / 12, NAME = 'VERSIONS 9 AND 10';
const s1 = () => S1(C, { name: NAME, raise: RAISE, drain: [[13, LO.main2[0][1]], [212, LO.main2[1][1]]], stairPost: [14, -6], door: [224, 260, '3′-0″ × 2′-4″'], out: 5.75, porch: { depth: 77.75, risers: 5, text: 'Version 9 porch, 7″ below sill; 5 risers of 6¾″; railings' },
  crawlNote: '30″ clear under the framing from the outside door to the first floor\'s air handler, which hangs in the north bay (heating system: see the 3D viewer). About 19″ under the lowest pipe and 20″ under the ducts.', wallNote: 'Raise the block walls about 37″ (four courses, a 4″ course and a sill) to keep 9′-0″ ceilings. New bond beam at the top. Engineer to design.' });

// ---------- P1: drains in the crawl space ----------
function P1() {
  const P = plan(120, 130, k1); let s = text(120, 62, 'CRAWL SPACE: DRAIN PLAN', 'big') + shell(P);
  for (const [x, z] of [...C.girders.flatMap((z) => C.posts.xs.map((x) => [x, z])), ...C.posts.extra]) s += P.R(x - 6, z - 6, x + 6, z + 6, 'ghost');
  for (const z of C.girders) s += P.R(C.x0, z - 1.75, C.x1, z + 1.75, 'ghost');
  for (const w of v9.walls.filter((w) => !w.exterior)) s += P.R(w.x0, w.z0, w.x1, w.z1, 'ghost');
  const H = C.hatch; s += P.R(H.x0, H.z0, H.x1, H.z1, 'hatch') + text(P.X((H.x0 + H.x1) / 2), P.Z(210), 'HATCH', 'xs', 'middle');
  s += P.R(C.drop.x - 12, C.drop.z - 12, C.drop.x + 12, C.drop.z + 12, 'cut');
  for (const r of drains.filter((r) => r.kind !== 'vent')) s += pipePlan(P, r, (p) => p[1] < 1);
  s += text(P.X(247), P.Z(D + 62), 'Existing sewer', 'old1') + text(P.X(247), P.Z(D + 69), 'locate and camera first', 'xs') + co(P.X(240), P.Z(D + 84)) + text(P.X(247), P.Z(D + 86), 'Two-way cleanout at grade', 't');
  s += co(P.X(26), P.Z(147.75) - 11) + co(P.X(26) - 14, P.Z(212)) + co(P.X(168.5) + 14, P.Z(14)) + co(P.X(240) + 15, P.Z(205)) + co(P.X(468.5) - 14, P.Z(226) + 12);
  s += leader(P.X(26), P.Z(150), P.X(44), P.Z(166), 'Vanity 2″') + leader(P.X(25), P.Z(221), P.X(12), P.Z(D + 11), 'Shower 2″') + leader(P.X(72), P.Z(220.9), P.X(72), P.Z(D + 11), 'Toilet 3″') + leader(P.X(168.5), P.Z(13), P.X(192), P.Z(34), 'Stack 3″ from bath 2') + leader(P.X(462), P.Z(129.4), P.X(440), P.Z(112), 'Kitchen sink + dishwasher 2″', 't', 'end') + leader(P.X(468.5), P.Z(229.5), P.X(440), P.Z(D + 11), 'Laundry stack 2″', 't', 'end');
  s += text(P.X(172), P.Z(98), '3″ at ¼″/ft →', 'g1', 'start', 90) + text(P.X(125), P.Z(207), '3″ at ¼″/ft →', 'g1', 'middle') + text(P.X(204), P.Z(207), '4″ →', 'g1', 'middle') + text(P.X(390), P.Z(221), '← 3″ at ¼″/ft', 'g1', 'middle') + text(P.X(252), P.Z(196), '4″ down', 'g1');
  const tag = (x, z, y, dx = 6, dy = -8) => `<g>${rect(P.X(x) + dx, P.Z(z) + dy - 11, 44, 14, 'tagb')}${text(P.X(x) + dx + 22, P.Z(z) + dy, `−${ft(y)}`, 'tg', 'middle')}</g>`;
  s += tag(26, 175, -LO.lav1[0][1] + 0.57, 8, 4) + tag(72, 212, -LO.main1[0][1], -22, -12) + tag(168.5, 40, -LO.main2[0][1] + 0.58, -52, 4) + tag(168.5, 212, -LO.main2[1][1], -52, -26) + tag(240, 212, -LO.main[1][1], -72, 24) + tag(462, 175, -LO.kitchen[0][1] + 0.95, -52) + tag(462, 226, -LO.east[1][1], -52, -14) + tag(254, 226, -LO.east[2][1], 12, -10);
  s += dim(P.X(0), P.Z(D) + 62, P.X(240), P.Z(D) + 62, '20′-0″') + dim(P.X(240), P.Z(D) + 62, P.X(W), P.Z(D) + 62, '20′-0″') + dim(P.X(0), P.Z(0) - 18, P.X(168.5), P.Z(0) - 18, ft(168.5)) + dim(P.X(462), P.Z(0) - 18, P.X(W), P.Z(0) - 18, '18″') + dim(P.X(0) - 24, P.Z(212), P.X(0) - 24, P.Z(D), ft(D - 212));
  s += notes(1240, 70, ['#HOW IT DRAINS', 'Bath 1 (first floor): the vanity\'s 2″ drain picks up the shower, then the toilet, and runs east along the south side as a 3″ main.', 'Bath 2 (second floor) comes down one 3″ stack in the north-west corner of the living room and runs south under the floor to meet it.', 'The kitchen sink and the washer meet at the south-east corner and share a 3″ line along the south wall.', 'Everything drops through one 24″ square opening in the slab, about 20″ inside the south wall, and goes down as a 4″ pipe to the existing sewer.',
    '#RULES USED', 'All pipe Schedule 40 PVC at ¼″ per foot. Hang it every 4′ from the joists.', 'Numbers in boxes: pipe centre below the finished floor. The slab is 3′-1″ below it.', 'No first-floor joist, beam or post is cut by a drain, and the hatch is clear of pipe.', 'CO: cleanout.',
    '#BEFORE ANY PIPE GOES IN', 'Open the slab at the sewer, measure the pipe depth, size and slope, and run a camera to the street or tank.', 'If it is a septic system: in Pennsylvania a 3-bedroom house is sized at 400 gallons a day. Have the township Sewage Enforcement Officer confirm the tank and field.', 'If the pipe is not at 20′-0″ or is not under the slab, only the short 4″ drop moves.', 'Pressure-test the drains before the subfloor goes down.'], 60);
  const rows = [['Fixture', 'Trap', 'Drain', 'Units'], ['Bath 1 shower', '2″', '2″', '2'], ['Bath 1 toilet', 'built in', '3″', '3'], ['Bath 1 vanity', '1½″', '2″', '1'], ['Bath 2 shower', '2″', '2″', '2'], ['Bath 2 toilet', 'built in', '3″', '3'], ['Bath 2 vanity', '1½″', '2″', '1'], ['Washer', '2″', '2″', '2'], ['Kitchen sink + dishwasher', '1½″', '2″', '2'], ['Total, counted one by one', '', '4″', '16']];
  let q = ''; rows.forEach((r, i) => { const y = 750 + i * 17; q += [130, 330, 410, 490].map((x, j) => text(x, y, r[j], i === 0 || i === 9 ? 'h' : 't')).join('') + line(125, y + 5, 540, y + 5, 'd'); });
  q += text(130, 938, 'Limits at ¼″ per foot: 3″ carries 42 units, 4″ carries 216.', 't');
  return sheet('P1', 'Crawl space drain plan', '¼″ = 1′-0″ on 17 × 11 paper', s + q, NAME);
}

// ---------- P2: each bathroom ----------
function P2() {
  let s = '';
  const fx = (P, list) => list.map((f) => { const sw = !f.facing || ['north', 'south'].includes(f.facing), w = sw ? f.width : f.depth, d = sw ? f.depth : f.width; return P.R(f.x, f.z, f.x + w, f.z + d, 'fx'); }).join('');
  const pick = (F, ids) => F.filter((f) => ids.includes(f.id)), vd = (P, x, z, r = 6) => `<circle cx="${P.X(x)}" cy="${P.Z(z)}" r="${r}" class="vd"/>`;
  { const k = 50 / 12, P = plan(170, 130 - 140 * k, k), z1 = D - EXT; // bath 1
    s += text(110, 70, 'BATH 1 (FIRST FLOOR)', 'big') + text(110, 92, 'Pipes below the floor, in the crawl space', 't');
    s += P.R(0, 143, EXT, D, 'wall') + P.R(0, z1, 116, D, 'wall') + P.R(EXT, 145.5, 112.5, 150, 'wet') + P.R(108, 150, 112.5, z1, 'w2') + P.R(62, 145.5, 92, 150, 'in') + P.R(108, 180, 112.5, 208, 'in');
    s += `<polygon points="${[[EXT, z1 - 36], [19.6, z1 - 36], [43.6, z1 - 12], [43.6, z1], [EXT, z1]].map(([x, z]) => `${P.X(x)},${P.Z(z)}`).join(' ')}" fill="#fff" stroke="#444"/>` + fx(P, pick(v9.fixtures, ['Toilet (bath 1)', 'Vanity (bath 1)']));
    for (const x of joistXs(C).filter((x) => x > 9 && x < 112)) s += line(P.X(x), P.Z(150), P.X(x), P.Z(z1), 'jl');
    for (const id of ['Bath 1 vanity', 'Bath 1 shower', 'Bath 1 toilet', 'Bath 1 main']) s += pipePlan(P, byId[id], (p) => p[0] < 169);
    s += vd(P, 26, 147.75) + text(P.X(34), P.Z(163), 'Vanity', 'lb') + text(P.X(28), P.Z(228), 'Shower', 'lb') + text(P.X(76), P.Z(226), 'Toilet', 'lb') + text(P.X(29), P.Z(186), '2″ (also the vent for the', 'g1') + text(P.X(29), P.Z(190), 'shower and the toilet)', 'g1') + text(P.X(116), P.Z(209), '3″ main east to sewer →', 'g1');
    s += dim(P.X(EXT), P.Z(D + 6), P.X(26), P.Z(D + 6), ft(26 - EXT)) + dim(P.X(26), P.Z(D + 6), P.X(72), P.Z(D + 6), ft(46)) + dim(P.X(72), P.Z(D + 6), P.X(108), P.Z(D + 6), ft(36)) + dim(P.X(-7), P.Z(150), P.X(-7), P.Z(212), ft(62)) + dim(P.X(-7), P.Z(212), P.X(-7), P.Z(z1), ft(z1 - 212)) + dim(P.X(98), P.Z(220.9), P.X(98), P.Z(z1), '12″'); }
  s += notes(90, 640, ['#BATH 1', 'The fixtures stay where they were. Only the vanity needs a vent: its 2″ drain runs past the shower and the toilet and vents them both (a horizontal wet vent).', 'The vanity\'s pipe is in the wall toward bedroom 1, at 1′-6⅜″ from the west wall, clear of the sliding door\'s pocket.', 'The porch is right above this bath, so the 1½″ vent cannot go straight up. It runs east inside that wall, over the door heads, and rises in the wall between bath 2 and the porch.', 'Toilet: flange 12″ off the south wall. Shower: 2″ trap, about 8″ from its vent.'], 78);
  { const k = 50 / 12, P = plan(800 - 150 * k, 140, k), F = v9.upper.fixtures; // bath 2
    s += text(730, 70, 'BATH 2 (SECOND FLOOR)', 'big') + text(730, 92, 'Pipes between the second-floor joists', 't');
    s += P.R(146, 0, 224, 6.5, 'w2') + P.R(150, 6.5, 156.5, 154.5, 'wet') + P.R(216, 6.5, 220.5, 150, 'w2') + P.R(156.5, 150, 220.5, 154.5, 'w2') + P.R(178.5, 150, 206.5, 154.5, 'in') + P.R(172, 0, 202, 6.5, 'in') + P.R(150, 52.5, 156.5, 88.5, 'in');
    s += fx(P, pick(F, ['Shower (bath 2)', 'Toilet (bath 2)', 'Vanity (bath 2)']));
    for (let x = 164.375; x < 216; x += 12) s += line(P.X(x), P.Z(6.5), P.X(x), P.Z(150), 'jl');
    for (const id of ['Bath 2 vanity', 'Bath 2 toilet', 'Bath 2 shower']) s += pipePlan(P, byId[id]);
    s += `<circle cx="${P.X(168.5)}" cy="${P.Z(12.25)}" r="9" class="stk"/>` + vd(P, 154.6, 108) + vd(P, 154.6, 147.75) + `<polyline points="${P.X(154.6)},${P.Z(108)} ${P.X(154.6)},${P.Z(147.75)}" class="vent" stroke-width="2.4" stroke-dasharray="7 4"/>`;
    s += text(P.X(194), P.Z(32), 'Shower', 'lb', 'middle') + text(P.X(186.5), P.Z(66), 'Toilet', 'lb') + text(P.X(180), P.Z(116), 'Vanity', 'lb') + text(P.X(171), P.Z(50), '3″', 'g1') + text(P.X(171), P.Z(84), '2″', 'g1') + text(P.X(176), P.Z(22), '2″', 'g1');
    s += dim(P.X(228), P.Z(6.5), P.X(228), P.Z(26), ft(19.5)) + dim(P.X(228), P.Z(26), P.X(228), P.Z(64), ft(38)) + dim(P.X(228), P.Z(64), P.X(228), P.Z(108), ft(44)) + dim(P.X(228), P.Z(108), P.X(228), P.Z(150), ft(42)) + dim(P.X(156.5), P.Z(-6), P.X(168.5), P.Z(-6), '12″') + dim(P.X(156.5), P.Z(160), P.X(216), P.Z(160), ft(59.5));
    s += leader(P.X(169), P.Z(11), P.X(188), P.Z(-3), '3″ stack, down the living room corner') + leader(P.X(154.6), P.Z(147.75), P.X(146), P.Z(166), 'Vents from both baths, up to the roof', 't') + leader(P.X(164.4), P.Z(108), P.X(146), P.Z(98), 'One 2½″ hole', 't', 'end'); }
  s += notes(1240, 130, ['#BATH 2', 'The toilet and the vanity move to the west wall, the vanity beside the door and the toilet under window U8. The shower stays.', 'That puts all three drains in one space between two joists. The vanity\'s 2″ drain crosses one joist, through a 2½″ hole at mid-depth (3¾″ is allowed); no other joist is touched.', 'As in bath 1, the vanity\'s drain vents the toilet and the shower.', 'The shower drain sits 1′-4¾″ from the west wall, not in the middle, to miss the joist.', 'Toilet: flange 12″ off the wall, 31½″ clear in front.',
    '#STACK', '3″, boxed 17½″ × 7⅜″ in the living room\'s north-west corner beside the TV wall. Wrapped in mineral wool for noise.',
    '#LAUNDRY', 'Washer: 2″ standpipe and trap in a boxed corner beside the dryer, down through the kitchen\'s south-east corner behind the counter. Vented straight up through the roof.', 'Put a drain pan under the washer, piped or fitted with a leak shut-off: the kitchen is below.',
    '#VENTS (orange)', 'Two go through the roof, both 3″, ending 12″ or more above it: one for the baths, one for the laundry.', 'Version 10: keep the clerestory windows within 10′ of the bath vent fixed shut.',
    '#KEY', 'Green: drains. Orange: vents. Thin grey: joists.'], 60);
  return sheet('P2', 'Bathroom drain layouts', '½″ = 1′-0″ on 17 × 11 paper', s, NAME);
}

// ---------- P3: riser diagram ----------
function P3() {
  const k = 1.6, iso = ([x, y, z]) => [175 + (x + z * 0.55) * k, 740 - (y + (D - z) * 0.42) * k];
  const pl = (pts, c, w = 1, extra = '') => `<polyline points="${pts.map((p) => iso(p).map((v) => v.toFixed(1)).join(',')).join(' ')}" class="${c}" stroke-width="${w}" ${extra}/>`;
  const level = (y, name) => pl([[0, y, 0], [W, y, 0], [W, y, D], [0, y, D], [0, y, 0]], 'lev') + text(iso([0, y, 0])[0] - 8, iso([0, y, 0])[1] + 4, name, 'lb', 'end');
  let s = text(90, 62, 'DRAIN AND VENT RISER DIAGRAM', 'big') + text(90, 84, 'Drawn from version 9\'s pipe model (version 10 differs only in how high its roof is). Not to scale.', 't');
  s += level(-RAISE, 'Slab') + level(0, '1st floor') + level(FLOOR2, '2nd floor');
  for (const r of drains.filter((r) => r.id !== 'H₂O')) s += pl(r.path, pipeClass(r), widthOf(r), 'stroke-linejoin="round"');
  const L = (p, dx, dy, t, a = 'start') => { const [x, y] = iso(p); return leader(x, y, x + dx, y + dy, t, 'lb', a); };
  s += L([26, 10, 147.75], -50, -10, 'Bath 1 vanity 2″', 'end') + L([25, -4, 221], -60, 24, 'Bath 1 shower 2″', 'end') + L([72, -4, 220.9], 24, -30, 'Bath 1 toilet 3″') + L([26, 60, 147.75], -40, -20, 'Bath 1 vent 1½″', 'end') + L([120, LO.main1[0][1] - 1, 212], -30, 60, '3″ main', 'end');
  s += L([168.5, 60, 12.25], -50, -20, 'Bath 2 stack 3″', 'end') + L([168.5, -11, 90], 60, -24, '3″ under the living room') + L([168.5, 118, 64], 60, 2, 'Bath 2 toilet 3″') + L([173.3, 118, 26], 60, -10, 'Bath 2 shower 2″') + L([158, 139.5, 108], 70, 36, 'Bath 2 vanity 2″') + L([153.3, 270, 147.75], -50, -10, 'Vent for both baths 2″, 3″ at roof', 'end');
  s += L([462, 8, 129.4], -50, -30, 'Kitchen sink 2″ (air admittance valve)', 'end') + L([468.5, 70, 229.5], 40, -10, 'Laundry stack 2″') + L([466.4, 150, 230.5], -50, -20, 'Washer standpipe 2″', 'end') + L([468.5, 205, 229.5], 40, -10, 'Laundry vent 2″, 3″ at roof') + L([360, -12.6, 226], 20, 60, '3″ kitchen + laundry');
  s += L([240, -46, 212], -70, 50, '4″ to existing sewer', 'end') + L([240, -56, 280], 60, -10, 'Existing sewer') + L([240, -42, D + 84], 40, 14, 'Cleanout at grade');
  s += notes(1370, 130, ['#ORDER OF WORK', '1. Find the sewer: open the slab 24″ × 24″ at 20′-0″ from the west wall, 20″ inside the south wall. Measure and camera it.', '2. Engineer signs off the block wall extension, ledgers, anchors and post bearing.', '3. Set the slab vapour barrier, piers, posts, beams and joists.', '4. Hang the crawl space drains from the joists, working back from the sewer at ¼″ per foot. Water-test them and have them inspected.', '5. Lay the subfloor.', '6. Frame the walls, run the stacks and vents, test again, then close the walls.',
    '#IF THE SEWER IS HIGH', `The 4″ drop leaves the crawl space at ${ft(-LO.main[1][1])} below the finished floor, about ${ft(RAISE + LO.main[1][1])} above the slab, so any pipe below the slab can be reached by gravity.`,
    '#CODE BASIS', 'International Residential Code, chapters 3, 5 and 25–32, as Pennsylvania adopts it. The local inspector has the final say, including on the air admittance valve and the wet vents.'], 44);
  return sheet('P3', 'Riser diagram', 'Not to scale', s, NAME);
}
await writePdf([s1(), P1(), P2(), P3()], fileURLToPath(new URL('./v9-v10-raised-floor-and-drains.pdf', import.meta.url)), process.argv[2], 'n9sheet');
