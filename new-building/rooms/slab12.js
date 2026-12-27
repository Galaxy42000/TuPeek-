// ============================================================================
//  VERSION 12: version 9's house on the existing slab. No crawl space and no raised ground:
//  to break out as little of the slab as possible (jackhammering), each group of drains goes
//  straight out through the south wall and they are collected outside it, under the porch's
//  loose pavers; bath 2 comes south through the joists, and the water lines run overhead. Inches, plan directions as in building.js; heights from the finished
//  first floor (0), which is the slab with a thin floor on it.
//  Sizing: STRUCTURE.md, "Version 12: on the existing slab".
//  ⚠ Known from the owner: slab on grade; block walls 8′ high; the sewer leaves through the
//  south wall at its midpoint, 20′ from either end. Its depth, and the slab's thickness,
//  are assumed.
// ============================================================================
import { makeDrains, drainRooms } from './crawl9.js';
import { EXT, W, D, FLOOR2, OLD, COLD, S, fall, last, run } from './crawlShared.js';

export const BLOCK_TOP = 96; // the existing walls: 8′ of block
const HOT = '#d8322f', SLAB_T = 4, SEWER = -18; // ⚠ existing pipe, assumed 18″ below the slab
const V1X = 26, WZ = 147.75, BX = 168.5, WET2 = 154.6, SX = 119, SY = 226, LX = 468.5, LZ = 229.5, EX = 458, MZ = 212, OZ = D + 29.5, PZ = 226.4; // where the drains come down (SX, SY: bath 2's stack, in the corner by door D3; EX: kitchen and laundry); MZ: bath 1's drain; OZ: the line outside; PZ: the water service's riser

// ---------- the trenches: [x0, z0, x1, z1] ----------
const IN_S = D - EXT, E = W - EXT;
const TRENCHES = [
  ['Bath 1 trench', [17, 203, 84, 223], '20″ wide, past the shower\'s trap to the toilet.'],
  ['Bath 1 vanity trench', [V1X - 6, 150, V1X + 6, 203], '12″ wide, north to the vanity\'s drain in the wall.'],
  ['Bath 1 way out', [63, 223, 81, IN_S], 'From the toilet to the south wall. Dig this one by hand beside the footing. A 5″ hole is cored through the block below the slab for a sleeve.'],
  ['Bath 2 stack pit', [111, 220, 127, IN_S], 'In the corner between bath 1\'s wall and side door D3, for the foot of bath 2\'s stack and its way out through the wall. By hand.'],
  ['Kitchen and laundry pit', [452, 219, E, IN_S], 'In the south-east corner, under the corner cabinet, for the foot of the laundry stack and its way out through the wall. By hand.'],
];
const AREA = TRENCHES.reduce((s, [, [a, b, c, d]]) => s + (c - a) * (d - b), 0) / 144; // sq ft (none of them overlap)
export const slabWork = {
  top: -1.1, t: SLAB_T, bottom: SEWER - 4, x0: EXT, x1: E, z0: EXT, z1: IN_S,
  trenches: TRENCHES.map(([id, box, notes]) => ({ id, box, notes })),
  outside: [{ id: 'Outside trench', box: [63, OZ - 9, EX + 9, OZ + 9], notes: 'Dug in the ground outside, 30″ out from the wall and clear of its footing, before the porch\'s gravel and pavers go down. 2″ of foam board, 24″ wide, over the pipe keeps frost off it. ⚠ Set it deeper if the existing sewer turns out to be deeper than drawn.' }],
  lines: { x: [V1X, 72, SX, 240, EX], z: [WZ, MZ, OZ] }, // (dimensioned on the blueprint)
  area: AREA,
  notes: `The existing slab stays, except for a few small cuts along the south wall. About ${Math.round(AREA)} sq ft comes out, and about ${(AREA * SLAB_T / 12 / 27).toFixed(1)} cubic yards of concrete goes back at 4″ thick. Saw the edges first, then break out between the cuts. To close up: compacted gravel round and over the pipes, a new 15-mil vapour barrier taped to the old one if there is one, #4 bars at 16″ drilled and glued into both edges, then new concrete finished flush. ⚠ Thickness, reinforcing and anything already buried in it are not known: scan it before cutting.`,
};

// ---------- drains ----------
const F2 = FLOOR2;
const lav1 = fall(-9.35, [[V1X, WZ], [V1X, MZ], [72, MZ]]); // 2″
const main1 = fall(last(lav1)[1], [[72, MZ], [72, OZ]]); // 3″ from the toilet on, out through the wall
// bath 2: everything falls south in the joist space at BX, to the south wall
const line2 = fall(114.4, [[BX, 35], [BX, 46], [BX, 64], [BX, 222.3]]); // 3″, between the second-floor joists
const lav2 = fall(116.5, [[WET2, 108], [WET2, 46], [BX, 46]]); // 2″
const soffit = fall(105.9, [[BX - 3, SY], [SX, SY]]); // 3″, west in the soffit over door D3
const west = fall(last(main1)[1], [[72, OZ], [SX, OZ], [240, OZ]]); // 4″, outside
const foot2 = fall(west[1][1] + 1, [[SX, SY], [SX, OZ]]);
const kitchen = fall(7, [[467.4, 131], [467.4, SY], [LX, LZ]]); // 2″, above the floor, behind the cabinets
const foot3 = fall(-9.5, [[LX, LZ], [EX, SY], [EX, OZ]]);
const east = fall(last(foot3)[1], [[EX, OZ], [240, OZ]]); // 3″, outside
const OLD_Y = (z) => SEWER - ((z - MZ) * S); // the existing sewer, as it goes
const UPSTAIRS = new Set(['Bath 1 vent', 'Bath 2 vent', 'Bath vent through roof', 'Washer', 'Laundry stack', 'Laundry vent', 'Laundry vent through roof']);

const water = (id, kind, path, notes) => ({ id, kind, d: 0.875, color: kind === 'hot' ? HOT : COLD, type: kind === 'hot' ? 'Hot water, ¾″ PEX, insulated' : 'Cold water, ¾″ PEX', path, notes });
// a hot and a cold line side by side, 2½″ apart: path(o) with o = 0 (cold) or 2.5 (hot)
const pair = (id, path, notes) => [water(`${id} cold`, 'cold', path(0), notes), water(`${id} hot`, 'hot', path(2.5), notes)];
const PEX = 'No line under the slab: west from the manifold through 1⅛″ holes at mid-depth in the second-floor joists.';
const RY = 114.8, F = F2 + 40; // the water lines' height in the joists, and the manifold's upstairs

export const makeSlabPlumbing = (roofAt) => [
  // ---- the way out ----
  run('Building drain', 4, west, 'drain', '4″ from the two baths, outside the south wall under the porch\'s pavers, to the existing sewer. 16 fixture units; a 4″ drain at ¼″ per foot takes 216. The stub of the old sewer inside the house is capped where it comes through the slab.', { label: '4″ · both baths · ¼″/ft', labelAt: [178, 0, OZ + 25] }),
  run('Sewer connection', 4, [[240, west[2][1], OZ], [240, OLD_Y(OZ), OZ]], 'drain', 'Both outside lines meet the existing sewer here, about 2′-6″ outside the south wall.', { label: 'Joins the existing sewer', labelAt: [276, 0, OZ + 26] }),
  { ...run('Existing sewer', 4, [[240, SEWER, MZ], [240, SEWER - 1.8, D + 108]], 'drain', `Out through the south wall at its midpoint, 20′-0″ from either end (from the owner). ⚠ Depth, size, material and slope not known: drawn 4″, 18″ below the slab. The new lines reach it with about ${(last(west)[1] - OLD_Y(OZ)).toFixed(0)}″ to spare, so if it is much shallower than that, they will not have enough fall. Dig it up outside and run a camera through it before cutting anything.`), color: OLD, label: 'Existing sewer, 20′ from each end', labelAt: [240, 0, 262] },
  run('Exterior cleanout', 4, [[240, SEWER - 1.6, D + 84], [240, -3.5, D + 84]], 'drain', 'Two-way cleanout at the ground, just clear of the porch floor, under the edge of its roof.'),
  // ---- bath 1 ----
  run('Bath 1 vanity', 2, [[V1X, 18, 156], [V1X, 17.9, WZ], ...lav1], 'drain', '1½″ trap at the wall, 2″ down in the wall and south under the slab. It carries only the vanity, so it also vents the shower and the toilet that join it (a horizontal wet vent). Cleanout in the wall above the floor.', { label: 'Vanity 2″', labelAt: [44, 0, 160] }),
  run('Bath 1 shower', 2, [[28.25, 0, 217.75], [28.25, -13.4, 217.75], [28.25, -13.4, 215.75], [28.25, -10.3, 214.3], [V1X, lav1[1][1], MZ]], 'drain', '2″ trap, about 6″ from the line that vents it. Leave a boxed-out hole in the patch round the trap so it can be set to the pan.', { label: 'Shower 2″', labelAt: [24, 0, 230] }),
  run('Bath 1 toilet', 3, [[72, 0, 217.65], [72, main1[0][1] + 0.12, 217.65], main1[0]], 'drain', 'Flange 12″ off the finished south wall, fixed to the new concrete.', { label: 'Toilet 3″', labelAt: [76, 0, 231] }),
  run('Bath 1 main', 3, main1, 'drain', '3″ from the toilet straight out through the south wall, in a sleeve sealed both ends.', { label: '3″ · bath 1', labelAt: [94, 0, 254] }),
  // ---- bath 2: south between the joists, over door D3, and down in the corner ----
  run('Bath 2 shower', 2, [[173.3, F2, 26], [173.3, 111.7, 26], [173.3, 111.7, 27.8], [173.3, 114.6, 29.6], [173.3, 114.55, 31], line2[0]], 'drain', '2″ trap in the joist space, so the shower drain sits toward the west end of the pan, 16¾″ off the wall. It is the only fixture upstream of the vented vanity drain, which is the most the code allows.'),
  run('Bath 2 vanity', 2, [[163, F2 + 18.1, 108], [WET2, F2 + 18, 108], ...lav2], 'drain', '1½″ trap at the wall, 2″ down in the wall, north in the next joist space and east through one joist (2½″ hole near mid-depth, 3¾″ allowed) into the main line. It carries only the vanity, so it also vents the toilet and the shower (a horizontal wet vent).'),
  run('Bath 2 toilet', 3, [[BX, F2, 64], line2[2]], 'drain', 'Flange 12″ off the wall, straight down between two second-floor joists into the main line.'),
  run('Bath 2 main', 3, [...line2, [BX, 106, SY], ...soffit], 'drain', '3″, south to the south wall in one joist space at ¼″ per foot, without cutting a joist. There it drops just under the ceiling and turns west in a boxed soffit over side door D3: straight down would put it in the landing at the foot of the stair. Cast iron, or PVC wrapped in mineral wool, for noise. Test it before the ceiling goes up.'),
  run('Bath 2 stack', 3, [last(soffit), ...foot2], 'drain', '3″, down in a boxed corner between bath 1\'s wall and side door D3, through the slab and straight out through the south wall in a sealed sleeve. Wrapped in mineral wool for noise. Cleanout just above the floor at its foot.', { label: 'Bath 2 stack 3″', labelAt: [142, 0, 254] }),
  // ---- kitchen and laundry ----
  run('Kitchen sink', 2, [[462, 18, 129.4], [467.4, 17.8, 131], ...kitchen], 'drain', 'Sink and dishwasher: down in the sink cabinet and south above the floor, behind the base cabinets (their backs notched), to the foot of the laundry stack. No slab is cut for it. Vented by an air admittance valve in the sink cabinet (the long window over the sink leaves no wall for a vent). ⚠ Check that the township accepts the valve.'),
  run('Kitchen and laundry way out', 3, [[LX, -6, LZ], ...foot3], 'drain', '3″ from the foot of the laundry stack, out through the south wall in a sealed sleeve. Cleanout above the floor in the corner cabinet.', { label: 'Kitchen + laundry 3″', labelAt: [436, 0, 212] }),
  run('Kitchen and laundry line', 3, east, 'drain', '3″ west outside the south wall, under the porch\'s pavers, at ¼″ per foot to the existing sewer.', { label: '3″ · kitchen + laundry · ¼″/ft', labelAt: [352, 0, OZ + 12] }),
  ...makeDrains(roofAt).filter((r) => UPSTAIRS.has(r.id)).map((r) => (r.id === 'Laundry stack' ? { ...r, path: [r.path[0], [LX, -6, LZ]], label: undefined } : r)),
  // ---- water ----
  { id: 'H₂O', kind: 'main', color: COLD, type: 'Water service', path: [[286, -18, D + 36], [286, -18, PZ], [286, 24, PZ]], notes: 'Existing water service, about 24′ from the west end, up under the high end of the stair to a shut-off. ⚠ Assumed to come up through the slab about here now: above the floor it is offset clear of the insulated wall, so no slab is cut for it.' },
  water('Cold water main', 'cold', [[286, 24, PZ], [351, 24, 228], [351, RY, 228], [351, RY, 225.2], [465.6, RY, 225.2], [465.6, F2 + 5.4, 225.2], [472.4, F2 + 5.4, 225.2], [472.4, F2 + 5.4, 201], [471.5, F, 201]], 'From the shut-off along the south wall under the stair and window S3, up beside door D4, and east through 1⅛″ holes at mid-depth in the joists to the manifold in the laundry. One line, so nothing is buried under the slab.'),
  { id: 'Water manifold', kind: 'main', color: '#5b6b78', d: 3, type: 'Hot and cold PEX manifold', path: [[471.5, F, 179], [471.5, F, 202]], notes: 'On the laundry\'s east wall beside the water heater. Each group of fixtures has its own shut-off here.' },
  water('Cold water to heater', 'cold', [[471.5, F, 180], [472.4, F2 + 48.5, 175.5]], 'From the manifold to the water heater.'),
  water('Hot water from heater', 'hot', [[472.4, F2 + 48.5, 170], [472.4, F2 + 34, 170], [472.4, F2 + 34, 182], [471.5, F, 182]], 'From the water heater to the manifold.'),
  ...pair('Bath 1', (o) => [[471.5, F, 183 - o], [469.5, F2 + 4, 183 - o], [469.5, RY, 183 - o], [148.6 + o * 0.8, RY, 183 - o], [148.6 + o * 0.8, RY, WZ], [148.6 + o * 0.8, 106.4 - o * 0.8, WZ], [19.5 + o, 106.4 - o * 0.8, WZ], [19.5 + o, 20, WZ]], `${PEX} Then west in the wall between bath 1 and bedroom 1, over the two door heads, and down to the vanity, clear of the pocket for the sliding door; ½″ branches to the shower and toilet are not drawn.`),
  ...pair('Bath 2', (o) => [[471.5, F, 188.5 - o], [467 + o, F2 + 4, 188.5 - o], [467 + o, 112.3, 188.5 - o], [467 + o, 112.3, 178 - o], [467 + o, RY, 178 - o], [159.5 + o, RY, 178 - o], [159.5 + o, RY, 114.5 - o * 1.4], [WET2, RY, 114.5 - o * 1.4], [WET2, F2 + 20, 114.5 - o * 1.4]], `${PEX} North in one joist space to the vanity's wall.`),
  ...pair('Kitchen', (o) => [[471.5, F, 195.5 + o], [467.5 + o, F2 + 4, 195.5 + o], [467.5 + o, RY, 195.5 + o], [467.5 + o, RY, 226.3], [467.5 + o, 14 - o, 226.3], [467, 14 - o, 225], [467, 14 - o, 133 + o], [462, 18, 133 + o]], 'South in one joist space, down the kitchen\'s boxed corner, and north behind the base cabinets to the sink.'),
];

const BLOCK_NOTE = 'The existing 8′ of block stays, bare outside, with a short framed wall of 2×8s on top (12¾″: a treated sill, studs and a double plate) to bring the ceiling to 9′-0″; the second-floor joists sit on it. ⚠ Wind-driven rain soaks through bare block, and with the insulation inside it stays colder and dries more slowly, so frost can flake it: repoint it and seal it with a breathable (silane or siloxane) water repellent. ⚠ The joint between block and wood is a hinge under wind: the engineer has to design the grouted top course, anchor bolts and straps.';

// Set version `v` on the slab
export function onSlab(v, { roofAt }) {
  v.slabWork = slabWork;
  v.blockTop = BLOCK_TOP;
  v.plumbing = makeSlabPlumbing(roofAt);
  v.slabJoints = []; // (under the new floor)
  Object.assign(v.palette, { floor: '#c9a97c', floorType: 'wood', floorPlankWidth: 7 });
  v.surfaces = { ...v.surfaces, floor: ['slabPlank'] };
  v.rooms.find((r) => r.name === 'Bath 1').floor = 'tile';
  for (const w of v.walls) if (w.exterior) w.notes = `${w.notes ? w.notes + ' ' : ''}${BLOCK_NOTE}${w.id === 'East wall' ? ' ⚠ The 16′ storefront leaves only one course of block over it: a steel lintel, checked for the gable wall above.' : ''}`;
  // the joists bear on the short walls: out to a rim board at each side
  Object.assign(v.upper.floorFraming, { z0: 1.5, z1: D - 1.5,
    notes: '2×12 Douglas fir-larch No. 1 joists at 12″ on centre, clear span 18′-10″ north–south, sitting on short 2×8 walls over the existing block, with a rim board along each side; ¾″ T&G subfloor glued and screwed. Stairwell framed with quadrupled trimmers and a tripled header on hangers. Designed for 40 psf live load and 15 psf dead (25 psf at tiled baths and the porch), L/360. See STRUCTURE.md. ⚠ To be checked by an engineer.' });
  drainRooms(v);
  // bath 2's stack comes down by door D3, not in the living room's north-west corner
  Object.assign(v.fixtures.find((f) => f.id === 'Plumbing chase (living)'), { x: 112.5, z: 222, width: 11, depth: IN_S - 222, height: 108, notes: 'Drywall box in the corner between bath 1\'s wall and door D3, for bath 2\'s 3″ stack; mineral wool round the pipe for noise.' });
  v.fixtures.push({ id: 'Drain soffit', type: 'Plumbing soffit', kind: 'box', x: 112.5, z: 221, width: 60.5, depth: IN_S - 221, height: 7, bottom: 101, label: false, notes: 'Drywall box under the ceiling over side door D3, 7″ high and about 8½″ deep, its underside 8′-5″ up. Bath 2\'s drain crosses in it from its joist space to the corner.' },
    { id: 'Water line chase', type: 'Plumbing chase', kind: 'box', x: 348, z: 225.5, width: 6, depth: IN_S - 225.5, height: 108, bottom: 0, label: false, notes: 'Slim drywall box between window S3 and door D4 for the cold water main going up to the laundry.' });
  return v;
}
