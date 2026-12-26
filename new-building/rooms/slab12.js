// ============================================================================
//  VERSION 12: version 9's house on the existing slab. No crawl space and no raised ground:
//  the slab is cut open (jackhammered), the new drains and water lines go in the trenches,
//  and it is patched. Inches, plan directions as in building.js; heights from the finished
//  first floor (0), which is the slab with a thin floor on it.
//  Sizing: STRUCTURE.md, "Version 12: on the existing slab".
//  ⚠ Known from the owner: slab on grade; block walls 8′ high; the sewer leaves through the
//  south wall at its midpoint, 20′ from either end. Its depth, and the slab's thickness,
//  are assumed.
// ============================================================================
import { makeDrains, drainRooms } from './crawl9.js';
import { EXT, W, D, FLOOR2, OLD, COLD, fall, last, run } from './crawlShared.js';

export const BLOCK_TOP = 96; // the existing walls: 8′ of block
const HOT = '#d8322f', SLAB_T = 4, SEWER = -18; // ⚠ existing pipe, assumed 18″ below the slab
const V1X = 26, WZ = 147.75, BX = 168.5, SZ = 12.25, LX = 468.5, LZ = 229.5, KX = 456, MZ = 212, PZ = 226.4; // where the drains come down; MZ: the main trench's middle; PZ: the water manifold, on the south wall's inside face

// ---------- the trenches: [x0, z0, x1, z1] ----------
const A = MZ - 12, B = MZ + 12, IN_S = D - EXT, E = W - EXT;
const TRENCHES = [
  ['Main trench', [17, A, E, B], '24″ wide, the length of the house, its south edge about 9″ clear of the wall so it does not disturb the footing. Everything drains into it.'],
  ['Bath 1 trench', [V1X - 9, 150, V1X + 9, A], '18″ wide, north to the vanity\'s drain in the wall.'],
  ['Bath 2 trench', [BX - 11, EXT, BX + 7, A], '18″ wide, north under the living room to the foot of bath 2\'s stack.'],
  ['Kitchen trench', [KX - 9, 120, KX + 9, A], '18″ wide, north under the east counter to the sink.'],
  ['Laundry stack pit', [KX - 6, B, E, IN_S], 'In the south-east corner, under the kitchen cabinets. Dig this one by hand beside the footing.'],
  ['Sewer connection pit', [222, B, 258, IN_S], 'Uncovers the existing sewer just inside the south wall. Dig this one first: how deep the pipe is decides whether everything else can drain by gravity.'],
  ['Water manifold pit', [289, B, 309, IN_S], 'Where the water lines go down from the manifold into the main trench.'],
];
const AREA = TRENCHES.reduce((s, [, [a, b, c, d]]) => s + (c - a) * (d - b), 0) / 144; // sq ft (none of them overlap)
export const slabWork = {
  top: -1.1, t: SLAB_T, bottom: SEWER - 4, x0: EXT, x1: E, z0: EXT, z1: IN_S,
  trenches: TRENCHES.map(([id, box, notes]) => ({ id, box, notes })),
  lines: { x: [V1X, 72, BX, 240, KX], z: [WZ, MZ] }, // (dimensioned on the blueprint)
  area: AREA,
  notes: `The existing slab stays, except where it is cut. About ${Math.round(AREA)} sq ft comes out, and about ${(AREA * SLAB_T / 12 / 27).toFixed(1)} cubic yards of concrete goes back at 4″ thick. Saw the edges first, then break out between the cuts. To close up: compacted gravel round and over the pipes, a new 15-mil vapour barrier taped to the old one if there is one, #4 bars at 16″ drilled and glued into both edges, then new concrete finished flush. ⚠ Thickness, reinforcing and anything already buried in it are not known: scan it before cutting.`,
};

// ---------- drains ----------
const lav1 = fall(-9.35, [[V1X, WZ], [V1X, MZ], [72, MZ]]); // 2″
const main1 = fall(last(lav1)[1], [[72, MZ], [BX, MZ]]); // 3″ from the toilet on
const main2 = fall(-9.5, [[BX, SZ], [BX, MZ]]);
const main = fall(last(main2)[1], [[BX, MZ], [240, MZ]]); // 4″ for both baths together
const kitchen = fall(-9, [[KX, 129.4], [KX, MZ]]);
const laundry = fall(-9.4, [[LX, LZ], [KX, MZ + 3], [KX, MZ]]);
const east = fall(Math.min(last(kitchen)[1], last(laundry)[1]), [[KX, MZ], [246, MZ]]); // 3″
const UPSTAIRS = new Set(['Bath 1 vent', 'Bath 2 vanity', 'Bath 2 toilet', 'Bath 2 shower', 'Bath 2 vent', 'Bath vent through roof', 'Washer', 'Laundry stack', 'Laundry vent', 'Laundry vent through roof']);

const water = (id, kind, path, notes) => ({ id, kind, d: 0.875, color: kind === 'hot' ? HOT : COLD, type: kind === 'hot' ? 'Hot water, ¾″ PEX, insulated' : 'Cold water, ¾″ PEX', path, notes });
// a hot and a cold line side by side, 2½″ apart: path(o) with o = 0 (cold) or 2.5 (hot)
const pair = (id, path, notes) => [water(`${id} cold`, 'cold', path(0), notes), water(`${id} hot`, 'hot', path(2.5), notes)];
const PEX = 'In the drain trench but above the drains, in one unbroken length inside a sleeve: no joints under the concrete.';
const WY = -7.4, F2 = FLOOR2;

export const makeSlabPlumbing = (roofAt) => [
  // ---- the way out ----
  run('Building drain', 4, [...main, [240, SEWER, MZ]], 'drain', '4″ from the two baths, down to the existing sewer. Cleanout here with a flush cover in the floor under the stair. 16 fixture units; a 4″ drain at ¼″ per foot takes 216.', { label: '4″ down to existing sewer', labelAt: [262, 0, 196] }),
  { ...run('Existing sewer', 4, [[240, SEWER, MZ], [240, SEWER - 1.8, D + 108]], 'drain', `Out through the south wall at its midpoint, 20′-0″ from either end (from the owner). ⚠ Depth, size, material and slope not known: drawn 4″, 18″ below the slab. The drains reach it with about ${(last(main)[1] - SEWER).toFixed(0)}″ to spare, so if it is much shallower than that, the far runs will not have enough fall. Open it up and run a camera through it before cutting anything else.`), color: OLD, label: 'Existing sewer, 20′ from each end', labelAt: [240, 0, 262] },
  run('Exterior cleanout', 4, [[240, SEWER - 1.6, D + 84], [240, -3.5, D + 84]], 'drain', 'Two-way cleanout at the ground, just clear of the porch floor, under the edge of its roof.'),
  // ---- bath 1 ----
  run('Bath 1 vanity', 2, [[V1X, 18, 156], [V1X, 17.9, WZ], ...lav1], 'drain', '1½″ trap at the wall, 2″ down in the wall and south under the slab. It carries only the vanity, so it also vents the shower and the toilet that join it (a horizontal wet vent). Cleanout in the wall above the floor.', { label: 'Vanity 2″', labelAt: [44, 0, 160] }),
  run('Bath 1 shower', 2, [[28.25, 0, 217.75], [28.25, -13.4, 217.75], [28.25, -13.4, 215.75], [28.25, -10.3, 214.3], [V1X, lav1[1][1], MZ]], 'drain', '2″ trap, about 6″ from the line that vents it. Leave a boxed-out hole in the patch round the trap so it can be set to the pan.', { label: 'Shower 2″', labelAt: [24, 0, 230] }),
  run('Bath 1 toilet', 3, [[72, 0, 217.65], [72, main1[0][1] + 0.12, 217.65], main1[0]], 'drain', 'Flange 12″ off the finished south wall, fixed to the new concrete.', { label: 'Toilet 3″', labelAt: [76, 0, 231] }),
  run('Bath 1 main', 3, main1, 'drain', '3″ from the toilet east under the slab at ¼″ per foot.', { label: '3″ · bath 1 · ¼″/ft', labelAt: [122, 0, 196] }),
  run('Bath 2 stack', 3, [[BX, 112.3, SZ], [BX, main2[0][1], SZ], ...main2.slice(1)], 'drain', '3″, down in a boxed corner behind the TV wall and south under the living room at ¼″ per foot. Wrap the vertical part in mineral wool for noise. Cleanout just above the floor at its foot.', { label: '3″ · bath 2 · ¼″/ft', labelAt: [BX, 0, 110] }),
  // ---- kitchen and laundry ----
  run('Kitchen sink', 2, [[462, 18, 129.4], [KX, 17.9, 129.4], ...kitchen], 'drain', 'Sink and dishwasher: down behind the cabinet and south under the counter. Vented by an air admittance valve in the sink cabinet (the long window over the sink leaves no wall for a vent). ⚠ Check that the township accepts the valve.', { label: 'Kitchen 2″', labelAt: [444, 0, 129] }),
  run('Laundry drain', 2, laundry, 'drain', 'From the foot of the laundry stack across to the main trench. Cleanout above the floor in the corner cabinet.', { label: 'Laundry 2″', labelAt: [458, 0, 234] }),
  run('Kitchen and laundry line', 3, [...east, [240, SEWER + 1, MZ]], 'drain', '3″ west along the main trench at ¼″ per foot to the sewer connection.', { label: '3″ · kitchen + laundry · ¼″/ft', labelAt: [372, 0, 196] }),
  ...makeDrains(roofAt).filter((r) => UPSTAIRS.has(r.id)).map((r) => (r.id === 'Laundry stack' ? { ...r, path: [r.path[0], laundry[0]], label: undefined } : r)),
  // ---- water ----
  { id: 'H₂O', kind: 'main', color: COLD, type: 'Water service', path: [[286, -18, D + 36], [286, -18, PZ], [286, 24, PZ]], notes: 'Existing water service, about 24′ from the west end, up under the high end of the stair to a shut-off beside the manifold. The riser moves about 3″ into the room, clear of the insulated wall. ⚠ Route below the slab assumed.' },
  { id: 'Water manifold', kind: 'main', color: '#5b6b78', d: 3, type: 'Hot and cold PEX manifold', path: [[289, 30, PZ], [309, 30, PZ]], notes: 'On the south wall under the stair, in the open where it can be reached. Each group of fixtures has its own shut-off here.', label: 'Water manifold', labelAt: [299, 0, 240] },
  ...pair('Bath 1', (o) => [[294 + o, 30, PZ], [294 + o, WY, PZ], [294 + o, WY, 207.5 - o], [19.5 + o, WY, 207.5 - o], [19.5 + o, WY, WZ], [19.5 + o, 20, WZ]], `${PEX} Up in the wall to the vanity, clear of the pocket for the sliding door; ½″ branches to the shower and toilet are not drawn.`),
  ...pair('Bath 2', (o) => [[299 + o, 30, PZ], [299 + o, WY, PZ], [299 + o, WY, 217 + o], [159.5 + o, WY, 217 + o], [159.5 + o, WY, 12], [159.5 + o, 114, 12], [159.5 + o, 114, 98 + o * 2], [154.6, 114, 98 + o * 2], [154.6, F2 + 20, 98 + o * 2]], `${PEX} Up the boxed corner beside bath 2's stack and south between two joists. No joist is cut.`),
  ...pair('Kitchen', (o) => [[304 + o, 30, PZ], [304 + o, WY, PZ], [304 + o, WY, 207.5 - o], [450 - o, WY, 207.5 - o], [450 - o, WY, 133], [462, WY, 133 + o], [462, 18, 133 + o]], `${PEX} Up inside the sink cabinet.`),
  water('Cold water to heater', 'cold', [[308, 30, PZ], [308, WY, PZ], [308, WY, 220.5], [460, WY, 220.5], [466.5, WY, 225.7], [466.5, F2 + 5.4, 225.7], [472.4, F2 + 5.4, 225.7], [472.4, F2 + 5.4, 175.5], [472.4, F2 + 48.5, 175.5]], `${PEX} Up the corner chase with the laundry stack to the water heater.`),
  water('Hot water from heater', 'hot', [[472.4, F2 + 48.5, 170], [472.4, F2 + 3.6, 170], [472.4, F2 + 3.6, 225.7], [468.6, F2 + 3.6, 225.7], [468.6, WY, 225.7], [460, WY, 223], [291, WY, 223], [291, WY, PZ], [291, 30, PZ]], `${PEX} Insulated, back down to the manifold.`),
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
  return drainRooms(v);
}
