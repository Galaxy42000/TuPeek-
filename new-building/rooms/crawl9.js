// ============================================================================
//  VERSIONS 9 AND 10: the raised first floor and the drain, waste and vent (DWV) layout.
//  Both have version 6's floor plans, so they share one design; each keeps its own roof,
//  porch and steps. As version 11 (crawl11.js), with 7″ more room to work in: 30″ clear
//  under the framing, so the finished floor is 37″ above the existing slab.
//  Inches, plan directions as in building.js; heights from the FINISHED FIRST FLOOR (0).
//  Used by building9.js, building10.js and the printed drawings (drawings/make9.mjs).
//  Sizing: STRUCTURE.md, "Versions 9 and 10: raised first floor".
//  ⚠ Known from the owner: slab on grade; the sewer leaves through the south wall at its
//  midpoint, 20′ from either end. Everything else about the existing pipe is assumed.
// ============================================================================
import { makeGrading, WALL } from './grading.js';
import { EXT, W, D, FLOOR2, JOIST2_TOP, OLD, COLD, S, fall, last, run } from './crawlShared.js';
export { FLOOR2, JOIST2_TOP };
export const RAISE = 37; // finished first floor above the existing slab: 30″ clear + 7″ of floor
const IN_N = EXT, IN_S = D - EXT, BAY = (IN_S - IN_N) / 3; // three equal joist bays, 6′-3″
const DECK = 1.5, JD = 5.5;
const FIRST = 13.625, LAST = W - 13.625, N = 8;
export const crawl = {
  slab: -RAISE, slabT: 4, deck: DECK,
  x0: EXT, x1: W - EXT, z0: IN_N, z1: IN_S,
  // the first common joist is set so that no drain, toilet flange or stack lands on one; the
  // extras are under the partitions east of bath 1 and bedroom 1, and one doubles the joist
  // under the foot of the stair, where its open-side stringer lands on a post
  joist: { depth: JD, spacing: 16, first: 17, extra: [110.25, 153.9, 191.5] },
  girders: [IN_N + BAY, IN_N + 2 * BAY], girder: { width: 3.5, depth: JD },
  posts: { xs: Array.from({ length: N }, (_, i) => FIRST + ((LAST - FIRST) * i) / (N - 1)), size: 3.5, pier: 12, pierH: 8, extra: [[192.25, 190.75]] },
  hatch: { x0: 289.75, z0: 196, x1: 320.25, z1: 222 },
  openings: [{ id: 'Return air', x0: 273.75, z0: 9.125, x1: 304.25, z1: 22 }], // (the heating system's floor grille, heat9.js)
  drop: { x: 240, z: 212, size: 24 },
  notes: {
    slab: 'The existing slab stays as the floor of the crawl space, 37″ below the finished floor. Clean it, seal cracks, and lay a 10-mil vapour barrier over it, turned up the walls. ⚠ Thickness not known: core it. The posts need at least 3½″ of sound concrete under them; where it is thinner, cracked or cut, pour a 16″ × 16″ × 12″ footing instead.',
    joists: '2×6 Douglas fir-larch No. 2 at 16″ on centre, spanning 6′-3″ between the ledgers and two flush beams, in face-mount hangers (LUS26 or equal). Only 46% of their bending strength is used. ¾″ T&G subfloor glued and screwed. The layout starts so that no toilet flange, drain or stack lands on a joist. Doubled round the access hatch and under the foot of the stair.',
    girders: '4×6 Douglas fir-larch No. 2, on edge, tops flush with the joists so the whole floor is 7″ deep. Runs the 40′ length of the house on posts 5′-4⅝″ apart; splice only over a post. 79% of its bending strength is used at 40 psf live and 20 psf dead.',
    posts: 'Pressure-treated 4×4 on a 12″ × 12″ × 8″ concrete pier doweled and grouted to the slab, with a post base below and a post cap above. Carries about 2,000 lb. Shim or adjust each one level: the slab may not be. One more post stands under the foot of the stair, where its open-side stringer lands (about 615 lb).',
    ledger: 'Pressure-treated 2×6 on the north and south block walls, about 190 lb per foot, anchored into grouted cells with ⅝″ anchors at 32″ on centre. ⚠ Anchors to be designed by the engineer.',
  },
};

// ---------- drains ----------
// Bath 1 (first floor, south-west corner). One vent, on the vanity: its 2″ drain is a
// horizontal wet vent for the shower and the toilet.
const V1X = 26, WZ = 147.75; // the vanity's drain, in the wall north of bath 1 (clear of the pocket door)
const lav1 = fall(-9.35, [[V1X, WZ], [V1X, 212], [72, 212]]); // 2″
const main1 = fall(last(lav1)[1], [[72, 212], [168.5, 212]]); // 3″ from the toilet on
// Bath 2 (second floor): one joist bay (x 165⅛–175⅝) north to a stack in the living room's
// north-west corner; the vanity's drain wet-vents the shower and toilet the same way
const BX = 168.5, WET2 = 154.6, SZ = 12.25;
const lav2 = fall(115, [[WET2, 108], [BX, 108], [BX, 64]]); // 2″
const line2 = fall(113.4, [[BX, 64], [BX, SZ]]); // 3″
const main2 = fall(-9.5, [[BX, SZ], [BX, 212]]);
const main = fall(last(main2)[1], [[BX, 212], [240, 212]]); // 4″ for both baths together
// Kitchen and laundry (south-east corner)
const LX = 468.5, LZ = 229.5;
const kitchen = fall(-8.5, [[462, 129.4], [462, 226]]);
const east = fall(-10.36, [[LX, LZ], [462, 226], [254, 226], [243, 215]]); // 3″ once the washer joins
const tie1 = 99, tie2 = FLOOR2 + 46;
const SEWER = -RAISE - 18; // ⚠ existing pipe, assumed 18″ below the slab

// roofAt(z): the height of the roof's surface, for the vents. o.notes.roofVent: extra note.
export const makeDrains = (roofAt, o = {}) => [
  // ---- the way out ----
  run('Sewer connection', 4, [...main, [240, SEWER, 212]], 'drain', '4″ building drain from both baths: turns down through a 24″ × 24″ opening cut in the slab, about 20″ inside the south wall (clear of the wall footing), and joins the existing sewer. Cleanout at the turn. 16 fixture units counted one by one; a 4″ drain at ¼″ per foot takes 216.', { label: '4″ down to existing sewer', labelAt: [252, -14, 200] }),
  { ...run('Existing sewer', 4, [[240, SEWER, 212], [240, SEWER - 1.8, D + 108]], 'drain', 'Out through the south wall at its midpoint, 20′-0″ from either end (from the owner). ⚠ Depth, size, material and slope not known: drawn 4″, 18″ below the slab. Locate and camera it before setting any drain heights.'), color: OLD, label: 'Existing sewer, 20′ from each end', labelAt: [240, -45, 262] },
  run('Exterior cleanout', 4, [[240, SEWER - 1.6, D + 84], [240, -15, D + 84]], 'drain', 'Two-way cleanout at grade, clear of the porch and steps.'),
  // ---- bath 1 ----
  run('Bath 1 vanity', 2, [[V1X, 18, 156], [V1X, 17.9, WZ], ...lav1], 'drain', '1½″ trap at the wall, 2″ down in the wall between bath 1 and bedroom 1 and south in the crawl space. It carries only the vanity, so it also vents the shower and the toilet that join it (a horizontal wet vent). Cleanout at its north end.', { label: 'Vanity 2″', labelAt: [38, -8, 160] }),
  run('Bath 1 shower', 2, [[25, 0, 221], [25, -13.4, 221], [25, -13.4, 219], [25, -10.2, 217.5], [V1X, lav1[1][1], 212]], 'drain', '2″ trap, about 8″ from the line that vents it.', { label: 'Shower 2″', labelAt: [24, -8, 230] }),
  run('Bath 1 toilet', 3, [[72, 0, 220.9], [72, main1[0][1] + 0.2, 220.9], main1[0]], 'drain', 'Flange 12″ off the finished south wall, more than 15″ clear each side of its centre; 3″ bend between two joists into the main.', { label: 'Toilet 3″', labelAt: [76, -8, 230] }),
  run('Bath 1 main', 3, main1, 'drain', '3″ from the toilet east along the south side of the crawl space at ¼″ per foot.', { label: '3″ · bath 1 · ¼″/ft', labelAt: [122, -10, 212] }),
  run('Bath 1 vent', 1.5, [[V1X, 17.9, WZ], [V1X, tie1, WZ], [WET2, tie1 + 2.7, WZ], [WET2, tie2, WZ]], 'vent', 'Up in the wall, over the two door heads just under the ceiling, and up into the wall between bath 2 and the porch. It has to go sideways because the porch is straight above bath 1.'),
  // ---- bath 2 and its stack ----
  run('Bath 2 vanity', 2, [[163, FLOOR2 + 18.1, 108], [WET2, FLOOR2 + 18, 108], ...lav2], 'drain', '1½″ trap at the wall, 2″ down in the wall and east through one joist (2½″ hole at mid-depth, 3¾″ allowed) into the bay the other drains run in. It carries only the vanity, so it also vents the toilet and the shower (a horizontal wet vent).'),
  run('Bath 2 toilet', 3, [[BX, FLOOR2, 64], ...line2], 'drain', 'Flange 12″ off the wall, straight down between two second-floor joists, then north in that bay to the stack.'),
  run('Bath 2 shower', 2, [[173.3, FLOOR2, 26], [173.3, 111.6, 26], [173.3, 111.6, 24.2], [173.3, 114.2, 22.6], [173.3, 114.1, 20], [BX, last(line2)[1] + 0.2, 15.2]], 'drain', '2″ trap in the same joist bay, so the shower drain sits toward the west end of the pan, 16¾″ off the wall. No joist is cut for it.'),
  run('Bath 2 vent', 2, [[WET2, FLOOR2 + 18, 108], [WET2, tie2 - 0.8, 108], [WET2, tie2, WZ], [WET2, tie2 + 6, WZ], [153.3, tie2 + 8, WZ], [153.3, roofAt(WZ) - 8, WZ]], 'vent', 'Up in the wall between bath 2 and the porch; bath 1\'s vent joins it 3′-10″ above the floor, so both baths share one hole in the roof.'),
  run('Bath vent through roof', 3, [[153.3, roofAt(WZ) - 8, WZ], [153.3, roofAt(WZ) + 14, WZ]], 'vent', `Enlarged to 3″ before the roof so it cannot frost shut; 12″ or more above the roof.${o.roofVent ? ` ${o.roofVent}` : ''}`),
  run('Bath 2 stack', 3, [last(line2), [BX, main2[0][1], SZ], ...main2.slice(1)], 'drain', '3″, down in a boxed corner behind the TV wall (living room, north-west corner) and south under the living room at ¼″ per foot. Wrap the vertical part in mineral wool for noise. Cleanout at its foot.', { label: '3″ · bath 2 · ¼″/ft', labelAt: [BX, -10, 110] }),
  // ---- kitchen and laundry ----
  run('Kitchen sink', 2, [[462, 18, 129.4], ...kitchen], 'drain', 'Sink and dishwasher: down behind the cabinet and south along the east wall. Vented by an air admittance valve in the sink cabinet (the long window over the sink leaves no wall for a vent). ⚠ Check that the township accepts the valve.', { label: 'Kitchen 2″', labelAt: [452, -8, 129] }),
  run('Washer', 2, [[466.4, FLOOR2 + 36, 230.5], [466.4, FLOOR2 + 8, 230.5], [467.2, FLOOR2 + 8, 230.2], [467.8, FLOOR2 + 11, 229.8], [LX, FLOOR2 + 10.9, LZ]], 'drain', '2″ standpipe and trap in the corner chase beside the washer.'),
  run('Laundry stack', 2, [[LX, FLOOR2 + 10.9, LZ], east[0]], 'drain', '2″, down between two second-floor joists into a boxed corner of the kitchen, behind the counter\'s corner. Cleanout at its foot.', { label: 'Laundry 2″', labelAt: [474, -8, 236] }),
  run('Kitchen and laundry line', 3, [...east, [240, last(east)[1] - 7, 212]], 'drain', '3″ from the south-east corner west along the south wall at ¼″ per foot, clear of the floor hatch, into the sewer connection below the main.', { label: '3″ · kitchen + laundry · ¼″/ft', labelAt: [372, -10, 226] }),
  run('Laundry vent', 2, [[LX, FLOOR2 + 10.9, LZ], [LX, roofAt(LZ) - 8, LZ]], 'vent', 'The laundry stack carried on up through the corner chase.'),
  run('Laundry vent through roof', 3, [[LX, roofAt(LZ) - 8, LZ], [LX, roofAt(LZ) + 14, LZ]], 'vent', 'Enlarged to 3″ before the roof so it cannot frost shut.'),
  // ---- water, as it comes in today ----
  { id: 'H₂O', kind: 'main', color: COLD, type: 'Water service', path: [[286, -RAISE - 14, D + 36], [286, -RAISE - 14, 219], [286, -RAISE + 14, 219]], notes: 'Existing water service, about 24′ from the west end; now ends in the crawl space at a shut-off within reach of the floor hatch. ⚠ Route below the slab assumed.' },
];
export const layout = { V1X, WZ, BX, WET2, SZ, LX, LZ, SEWER, tie1, tie2, lav1, main1, lav2, line2, main2, main, kitchen, east };

// Raise version `v` (9 or 10) onto it: ground, floor finish, bath 2's fixtures, the chases,
// hatch and crawl space door. veneer: how far the stone stands out from the block.
export function raiseFloor(v, { roofAt, veneer, roofVent }) {
  v.grade -= RAISE;
  v.grading = makeGrading(v.grade, veneer, [224, 260]); // the ground filled up against the house again
  v.crawl = crawl;
  v.plumbing = makeDrains(roofAt, { roofVent });
  v.slabJoints = [];
  Object.assign(v.palette, { floor: '#c9a97c', floorType: 'wood', floorPlankWidth: 7 }); // white oak on the framed floor
  v.surfaces = { ...v.surfaces, floor: ['raisedOakFloor'] };
  v.rooms.find((r) => r.name === 'Bath 1').floor = 'tile';
  for (const w of v.walls) if (w.exterior) w.notes = `${w.notes ? w.notes + ' ' : ''}Raised about 37″ (four courses, a 4″ course and a sill) to keep the 9′-0″ ceilings over the raised floor; the openings move up with it. ⚠ New bond beam, reinforcing and the footing to be engineered.`;
  const F = v.fixtures;
  // the meter and outdoor outlets keep their height above the ground, which comes up again
  for (const f of F) if (f.id === 'METER' || f.id.startsWith('⌽')) f.bottom -= RAISE - (WALL - v.grade);
  F.push(
    { id: 'Crawl space hatch', type: 'Floor access hatch', kind: 'box', x: crawl.hatch.x0, z: crawl.hatch.z0, width: crawl.hatch.x1 - crawl.hatch.x0, depth: crawl.hatch.z1 - crawl.hatch.z0, height: 0.2, bottom: 0, color: '#a98757', label: false, notes: 'Insulated, gasketed lift-out hatch under the high end of the stair, 30½″ × 26″ clear (18″ × 24″ is the least allowed).' },
    { id: 'Crawl space door', type: 'Exterior crawl space access door', kind: 'box', x: 224, z: -veneer - 1.4, width: 36, depth: veneer + 1.4, height: 28, bottom: -RAISE + 0.5, color: '#1d1f1e', label: false, notes: 'Insulated, weathertight door through the block on the north side, 3′-0″ × 2′-4″, for bringing in pipe and working on the drains. ⚠ Needs a lintel.' },
  );
  return drainRooms(v);
}
// the chases for the pipes, and bath 2 arranged round its drains (version 12 too)
export function drainRooms(v) {
  const U = v.upper.fixtures, up = (id) => U.find((f) => f.id === id);
  v.fixtures.push(
    { id: 'Plumbing chase (living)', type: 'Plumbing chase', kind: 'box', x: 156.125, z: EXT, width: 17.5, depth: 7.375, height: 108, bottom: 0, label: false, notes: 'Drywall box in the corner beside the TV wall, for the 3″ stack from bath 2; mineral wool round the pipe for noise, insulation behind it.' },
    { id: 'Plumbing chase (kitchen)', type: 'Plumbing chase', kind: 'box', x: 464.375, z: 224.875, width: 8, depth: 8, height: 71, bottom: 37, label: false, notes: 'Drywall box in the corner over the counter for the 2″ laundry drain, which carries on down behind the corner cabinet.' },
  );
  // bath 2: the toilet and vanity trade places along the west wall, so all three drains fall
  // in one joist bay and the vents rise in one wall
  Object.assign(up('Toilet (bath 2)'), { x: 156.5, z: 54.5, facing: 'east' });
  Object.assign(up('Vanity (bath 2)'), { x: 156.5, z: 90, facing: 'east' });
  const bath2 = v.upper.rooms.find((r) => r.name === 'Bath 2');
  bath2.notes = 'Next to the porch: shower across the north end, the toilet under high window U8 and the vanity with an LED mirror along the west (wet) wall; high window U3 over the shower.';
  U.push({ id: 'Plumbing chase (laundry)', type: 'Plumbing chase', kind: 'box', x: 463.5, z: 225.5, width: 10, depth: 8.5, height: 108, bottom: 0, label: false, notes: 'Drywall box in the corner beside the dryer for the washer\'s standpipe and the vent; the washer box is on its west side.' });
  return v;
}
