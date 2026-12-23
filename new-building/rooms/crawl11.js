// ============================================================================
//  VERSION 11: the raised first floor and the drain, waste and vent (DWV) layout.
//  Inches, plan directions as in building.js; heights from the FINISHED FIRST FLOOR (0),
//  which is 30″ above the existing slab. Used by building11.js and by the printed
//  drawings (drawings/make.mjs), so the model and the sheets always agree.
//  Sizing: STRUCTURE.md, "Version 11: raised first floor".
//  ⚠ Known from the owner: slab on grade; the sewer leaves through the south wall at its
//  midpoint, 20′ from either end. Everything else about the existing pipe (its depth,
//  size, material and slope) is assumed and has to be found by opening the slab.
// ============================================================================
export const RAISE = 30; // finished first floor above the existing slab
const EXT = 7.625, W = 480, D = 240.5;
const IN_N = EXT, IN_S = D - EXT, BAY = (IN_S - IN_N) / 3; // three equal joist bays, 6′-3″
const DECK = 1.5; // ¾″ finish floor + ¾″ T&G subfloor
const JD = 5.5; // 2×6 joists and 4×6 beams, flush
export const FLOOR2 = 121.5, JOIST2_TOP = 120; // second floor: finished level, top of its 2×12s

const FIRST = 13.625, LAST = W - 13.625, N = 8;
export const crawl = {
  slab: -RAISE, slabT: 4, deck: DECK,
  x0: EXT, x1: W - EXT, z0: IN_N, z1: IN_S,
  // the first common joist is set so that no drain, toilet flange or stack lands on one;
  // the extra joist is under the partition east of the primary suite
  joist: { depth: JD, spacing: 16, first: 26, extra: [10.625, 163.25] },
  girders: [IN_N + BAY, IN_N + 2 * BAY], girder: { width: 3.5, depth: JD },
  posts: { xs: Array.from({ length: N }, (_, i) => FIRST + ((LAST - FIRST) * i) / (N - 1)), size: 3.5, pier: 12, pierH: 8 },
  hatch: { x0: 42.75, z0: 46, x1: 73.25, z1: 72 },
  drop: { x: 240, z: 212, size: 24 },
  notes: {
    slab: 'The existing slab stays as the floor of the crawl space, 30″ below the finished floor. Clean it, seal cracks, and lay a 10-mil vapour barrier over it, turned up the walls. ⚠ Thickness not known: core it. The posts need at least 3½″ of sound concrete under them; where it is thinner, cracked or cut, pour a 16″ × 16″ × 12″ footing instead.',
    joists: '2×6 Douglas fir-larch No. 2 at 16″ on centre, spanning 6′-3″ between the ledgers and two flush beams, in face-mount hangers (LUS26 or equal). Only 46% of their bending strength is used. ¾″ T&G subfloor glued and screwed. The layout starts so that no toilet flange, drain or stack lands on a joist. Doubled round the access hatch.',
    girders: '4×6 Douglas fir-larch No. 2, on edge, tops flush with the joists so the whole floor is 7″ deep. Runs the 40′ length of the house on posts 5′-4⅝″ apart; splice only over a post. 79% of its bending strength is used at 40 psf live and 20 psf dead.',
    posts: 'Pressure-treated 4×4 on a 12″ × 12″ × 8″ concrete pier doweled and grouted to the slab, with a post base below and a post cap above. Carries about 2,000 lb. Shim or adjust each one level: the slab may not be.',
    ledger: 'Pressure-treated 2×6 on the north and south block walls, about 190 lb per foot, anchored into grouted cells with ⅝″ anchors at 32″ on centre. ⚠ Anchors to be designed by the engineer.',
  },
};

// ---------- drains ----------
const WASTE = '#2f8f57', VENT = '#e09a2b', OLD = '#8a5a3a', COLD = '#2a62d6';
const S = 1 / 48; // ¼″ per foot
const OD = { 1.5: 1.9, 2: 2.375, 3: 3.5, 4: 4.5 }; // outside diameters, Schedule 40 PVC
// a run through plan points [x, z], falling at ¼″ per foot from height y
const fall = (y, pts) => pts.map((p, i) => { if (i) y -= S * Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); return [p[0], y, p[1]]; });
const last = (r) => r[r.length - 1];
const run = (id, size, path, kind, notes, o = {}) => ({ id, size, kind, d: OD[size], color: kind === 'vent' ? VENT : WASTE, type: `${kind === 'vent' ? 'Vent' : 'Drain'}, ${{ 1.5: '1½', 2: '2', 3: '3', 4: '4' }[size]}″ PVC`, path, notes, ...o });
const roofAt = (z) => FLOOR2 + 108 + 12 - (5 / 12) * 6.5 + (5 / 12) * Math.min(z, D - z); // roof surface

// Bath 1 (first floor): everything drops into one 3″ line under its wet wall (x 100–104½)
const WET1 = 102.25, T1 = 100;
const trunkA = fall(-8.93, [[T1, 30], [T1, 212], [230.4, 212]]); // 3″
const at1 = (z) => trunkA[0][1] - S * (z - 30); // its height where a branch joins
const showerArm = fall(-8.2, [[132.75, 25.6], [WET1, 25.6]]);
const wcArm = fall(-9.1, [[116.5, 58.7], [T1, 58.7]]);
// Bath 2 and the laundry: one joist bay (x 225⅛–235⅝) straight to a stack on the south wall
const ST = [230.4, 229.5], WET2 = 142.25, LX = 226.8;
const tubArm = fall(115, [[233, 69], [LX, 75.2], [LX, WET2]]);
const tubLine = fall(last(tubArm)[1], [[LX, WET2], [LX, 154.4], [ST[0], 158]]);
const wc2 = fall(113.5, [[ST[0], 128], [ST[0], ST[1]]]);
const lav2 = fall(FLOOR2 + 18, [[194, WET2], [LX, WET2]]);
const stackFoot = fall(-14.95, [[ST[0], ST[1]], [ST[0], 212]]);
const main = fall(last(trunkA)[1], [[230.4, 212], [240, 212]]); // 4″ from the foot of the stack
const kitchen = fall(-8.5, [[462, 127.6], [462, 212], [248, 212]]);
const tie1 = 46, tie2 = FLOOR2 + 46; // vents join 6″ or more above the highest rim (a 36″ counter)
const SEWER = -48; // ⚠ existing pipe, assumed 18″ below the slab

export const drains = [
  // ---- the way out ----
  run('Sewer connection', 4, [...main, [240, SEWER, 212]], 'drain', '4″ building drain: turns down through a 24″ × 24″ opening cut in the slab, 20″ inside the south wall (clear of the wall footing), and joins the existing sewer. Cleanout at the turn. 16 fixture units counted one by one; a 4″ drain at ¼″ per foot takes 216.', { label: '4″ down to existing sewer', labelAt: [252, -14, 222] }),
  { ...run('Existing sewer', 4, [[240, SEWER, 212], [240, SEWER - 1.8, D + 108]], 'drain', 'Out through the south wall at its midpoint, 20′-0″ from either end (from the owner). ⚠ Depth, size, material and slope not known: drawn 4″, 18″ below the slab. Locate and camera it before setting any drain heights.'), color: OLD, label: 'Existing sewer, 20′ from each end', labelAt: [240, -40, 262] },
  run('Exterior cleanout', 4, [[240, SEWER - 1.6, D + 96], [240, -33, D + 96]], 'drain', 'Two-way cleanout at grade, clear of the new porch and steps.'),
  // ---- bath 1 ----
  run('Bath 1 main', 3, trunkA, 'drain', 'Under bath 1\'s wet wall, south under both beams, then east along the south side of the crawl space, all at ¼″ per foot. Cleanouts at its north end and at the turn.', { label: '3″ · bath 1 · ¼″/ft', labelAt: [T1, -10, 170] }),
  run('Bath 1 main (head)', 2, [last(showerArm), [T1, -8.93, 30]], 'drain', 'From the shower into the 3″ main.'),
  run('Bath 1 shower', 2, [[132.75, 0, 25.6], [132.75, -11.4, 25.6], [131, -11.4, 25.6], [129.5, -8.27, 25.6], last(showerArm)], 'drain', '2″ trap and trap arm, 2′-7″ to its vent (8′ allowed).', { label: 'Shower 2″', labelAt: [134, -8, 18] }),
  run('Bath 1 toilet', 3, [[116.5, 0, 58.7], ...wcArm], 'drain', 'Flange 12″ off the finished wall and centred 15″ from the shower and the vanity; 3″ bend under the joist into the main.', { label: 'Toilet 3″', labelAt: [120, -8, 58.7] }),
  run('Bath 1 vanity', 2, [[106, 18, 87.5], [WET1, 17.9, 87.5], [WET1, at1(87.5) + 0.1, 87.5], [T1, at1(87.5), 87.5]], 'drain', '1½″ trap at the wall, 2″ down in the wet wall.', { label: 'Vanity 2″', labelAt: [92, -8, 87.5] }),
  run('Bath 1 shower vent', 1.5, [last(showerArm), [WET1, tie1, 25.6], [WET1, tie1 + 0.8, 87.5]], 'vent', 'Straight up in the wet wall.'),
  run('Bath 1 toilet vent', 1.5, [[WET1, wcArm[0][1] - S * 14.25, 58.7], [WET1, tie1 + 0.4, 58.7]], 'vent', 'Off the top of the toilet\'s 3″ arm, up in the wet wall.'),
  run('Bath 1 vent', 2, [[WET1, 17.9, 87.5], [WET1, 114, 87.5], [WET1, 114.3, 110], [120.25, 114.5, 110], [120.25, roofAt(110) - 8, 110]], 'vent', 'All three vents join it 3′-10″ above the floor. It crosses two joists between the floors (2½″ holes at mid-depth) into the wall between the hall and bedrooms 2 and 3, and up to the roof.'),
  run('Bath 1 roof vent', 3, [[120.25, roofAt(110) - 8, 110], [120.25, roofAt(110) + 14, 110]], 'vent', 'Enlarged to 3″ before the roof so it cannot frost shut; 12″ or more above the roof.'),
  // ---- the stack: bath 2 and the laundry ----
  run('Stack', 3, [[...[ST[0], last(wc2)[1], ST[1]]], ...stackFoot], 'drain', '3″ stack in a chase on the south wall between the front door and the slider, from bath 2 and the laundry down to the main, almost straight over the sewer. Wrap it in mineral wool: it passes the living area. Cleanout at its foot.', { label: '3″ stack · bath 2 + laundry', labelAt: [214, -8, 229.5] }),
  run('Stack vent', 3, [[ST[0], last(wc2)[1], ST[1]], [ST[0], roofAt(ST[1]) + 14, ST[1]]], 'vent', 'The stack carried on up through the laundry\'s chase and the roof.'),
  run('Bath 2 toilet', 3, [[ST[0], FLOOR2, 128], ...wc2], 'drain', 'Drops between two second-floor joists and runs south in that bay to the stack: no joist is drilled.'),
  run('Bath 2 tub', 2, [[233, FLOOR2, 69], [233, 111.6, 69], [232, 111.6, 70], ...tubArm], 'drain', '2″ trap and trap arm in the same joist bay, 6′-4″ to its vent (8′ allowed). Falls less than one pipe diameter on the way.'),
  run('Bath 2 tub line', 2, tubLine, 'drain', 'On from its vent into the toilet\'s 3″ line.'),
  run('Bath 2 vanity', 1.5, [[194, lav2[0][1] + 0.1, 138], ...lav2], 'drain', '1½″, east in the wet wall to the tub\'s vent.'),
  run('Bath 2 wet vent', 2, [last(lav2), last(tubArm)], 'drain', 'The vanity\'s 2″ drain is also the tub\'s vent (a wet vent).'),
  run('Bath 2 toilet vent', 1.5, [[ST[0], 113.2, WET2], [ST[0], tie2 + 0.1, WET2]], 'vent', 'Off the top of the 3″ line, up in the wet wall.'),
  run('Bath 2 vent', 2, [last(lav2), [LX, tie2, WET2], [248.25, tie2 + 0.4, WET2], [248.25, tie2 + 2.2, 237.25], [ST[0], tie2 + 2.6, 237.25], [ST[0], tie2 + 5, ST[1]]], 'vent', 'Joins above the vanity rim, then inside the walls to the stack vent, so bath 2 and the laundry need one hole in the roof between them. (2×6 studs at bath 2\'s south and east walls: a 2″ pipe is too big to run through 2×4s.)'),
  run('Washer', 2, [[226, FLOOR2 + 36, 229.5], [226, FLOOR2 + 8, 229.5], [227, FLOOR2 + 8, 229.5], [227.6, FLOOR2 + 11, 229.5], [ST[0], FLOOR2 + 10.9, 229.5]], 'drain', '2″ standpipe and trap in the chase beside the washer, into the stack above bath 2\'s connection, so the stack vent serves it.'),
  // ---- kitchen ----
  run('Kitchen sink', 2, [[462, 18, 127.6], ...kitchen, [240, kitchen[2][1] - 8, 212]], 'drain', 'Sink and dishwasher: down behind the cabinet, south and west along the walls at ¼″ per foot into the sewer connection below the main. Vented by an air admittance valve in the sink cabinet (the window over the sink leaves no wall for a vent). Cleanout at the corner. ⚠ Check that the township accepts the valve.', { label: '2″ · kitchen · ¼″/ft', labelAt: [380, -10, 212] }),
  // ---- water, as it comes in today ----
  { id: 'H₂O', kind: 'main', color: COLD, type: 'Water service', path: [[286, -44, D + 36], [286, -44, D - EXT - 6], [286, -14, D - EXT - 6]], notes: 'Existing water service, about 24′ from the west end; now ends in the crawl space at a shut-off. ⚠ Route below the slab assumed.' },
];
// (for the drawings and the check)
export const layout = { WET1, WET2, ST, SEWER, tie1, tie2, roofAt, trunkA, main, kitchen };
