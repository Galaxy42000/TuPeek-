import v1 from './building.js';
import { crawl, drains, layout, RAISE } from './crawl11.js';
import { insulateRoof } from './roofFoam.js';
import { flight } from './crawlShared.js';
import { wrapOutside, insulationView, OUT_SIDING as OUT } from './exteriorFoam.js';
import { heat11 } from './heat11.js';

// ============================================================================
//  3088 DELPS — VERSION 11: a fresh layout inside the existing block shell. Only the
//  outside footprint is kept (40′-0″ × 20′-0½″ of 8″ block); every door and window is
//  placed new, and the inside is designed from scratch:
//  • a 3-bedroom, 2-bath house with a laundry room;
//  • first floor: the primary bedroom and its walk-in closet at the west end, bath 1 beside
//    them with doors from both the bedroom and the great room (no need to go through a
//    bedroom to reach it), and
//    one open kitchen, dining and living space. Its east two-thirds are open to the roof:
//    a double-height great room under the vaulted ceiling, lit by high windows north and
//    south and a glass wall in the east gable;
//  • an open-riser stair along the north wall of the great room, climbing west;
//  • second floor (about 400 sq ft, over the west end): bedrooms 2 and 3, bath 2 and the
//    laundry, off a hall at the top of the stair;
//  • the first floor is raised 37″ over the existing slab on a post-and-beam floor, for a
//    crawl space 30″ high in the clear with every drain in it (rooms/crawl11.js) and the
//    first floor's air handler (rooms/heat11.js). The block walls go up 37″ too, so the ceilings stay 9′-0″; porches and steps bring the doors down to the ground;
//  • outside: white board-and-batten over the block and up the second floor, a black
//    standing-seam roof, black windows, cedar soffits; canopies over the doors.
//  Inches, plan directions (x east from the west outside face, z south from the north
//  outside face), as in building.js. Heights upstairs are from the second floor.
// ============================================================================

const v11 = structuredClone(v1);

const W = 480, D = 240.5, EXT = 7.625, P = 4.5, EXTU = 6.5;
const UP = v1.upper.floor, UH = v1.upper.height; // second floor 10′-1½″ up, 9′-0″ walls
const HEAD = 88; // tops of the first floor's doors and windows, 7′-4″
const PITCH = v1.roof.pitch;
// the plan
const SUITE = 161; // the primary suite's east wall (west face); the great room east of it
const BED_N = 101; // the primary bedroom's north wall (north face): bath and closet north of it
const BATH_E = 100; // the primary bath's east wall (west face): the closet east of it
// the stair: along the north wall, 3′-6″ wide, its bottom riser at x 315½ climbing west to
// the second floor at x 165½: 16 risers of 7 19/32″, 15 treads of 10″
const ST = { z0: EXT, z1: EXT + 42, bottom: 315.5, top: SUITE + P };
// upstairs
const UB = 118; // bedrooms 2 and 3: west of this (their east wall's west face)
const HALL_E = 165; // the hall: from UB + P to here (the bath and laundry wall)
const VOID = 250.5; // east of this the second floor is open to the great room below
const BATH2_S = 140; // bath 2 north of this, the laundry south of it (north face of their wall)

const win = (id, at, width, notes, o = {}) => ({ id, type: 'window', at, width, bottom: HEAD - 48, height: 48, ...o, notes });
const door = (id, at, hinge, notes, o = {}) => ({ id, type: 'door', door: 'swing', hinge, at, width: 36, height: 84, lites: 1, glass: 'clear', frame: 'fiberglass', materials: ['glassEntryDoor'], ...o, notes });

Object.assign(v11, {
  id: 'building-v11',
  name: '3088 Delps · Version 11',
  versionLabel: 'Version 11<br><small>New layout · great room</small>',
});
v11.style = { ...v11.style, exterior: 'Modern farmhouse' };
Object.assign(v11.palette, {
  siding: '#eceae4', // white board-and-batten, second floor and gables
  cmuClad: '#eceae4', // the same over the block on the first floor
  roofMetal: '#1e1f21', // black standing seam
  fascia: '#1d1f1e',
  soffit: '#b98654', // cedar
  roofUnder: '#b98654',
  floor: '#c9a97c', floorType: 'wood', floorPlankWidth: 7, // wide-plank white oak on the new framed floor
});
v11.grade = v1.grade - RAISE; // the ground, below the raised floor
v11.crawl = crawl;
v11.plumbing = drains;
v11.surfaces = { ...v11.surfaces, siding: ['boardBattenWhite'], masonry: ['cmuCladWhite'], floor: ['raisedOakFloor'] };
Object.assign(v11.roof, {
  overhang: 18, rake: 12, fascia: 8,
  notes: `Gable roof, ${PITCH * 12}-in-12, ridge east–west, black standing-seam metal, 1′-6″ eaves and 1′ rakes with cedar soffits. Over the great room it is the ceiling, two storeys up. ⚠ Overhangs and roofing assumed.`,
});
v11.dimensions = [
  { from: [0, -64], to: [W, -64], text: '40′-0″', notes: 'Overall, outside faces (the existing block shell).' },
  { from: [-60, 0], to: [-60, D], text: '20′-0½″', notes: 'Overall, outside faces (the existing block shell).' },
];

// ---------- first floor ----------
v11.walls = [
  // the outside block walls, with new openings (the old ones filled with block)
  { id: 'North wall', exterior: true, inside: 'south', x0: 0, z0: 0, x1: W, z1: EXT,
    notes: 'Existing concrete block, raised 37″ with new block to keep the 9′ ceiling over the raised floor; all openings new. ⚠ Lintels and the join to the new courses to be designed.',
    openings: [
      win('N1', 118, 30, 'Bath 1: high window, obscure glass, over the shower.', { bottom: 60, height: 28 }),
      win('N2', 340, 48, 'Great room, between the stair and the back door.'),
      door('D2', 400, 'east', 'Back door, from the kitchen to the drive: full-lite glass in a fiberglass border.'),
    ] },
  { id: 'South wall', exterior: true, inside: 'north', x0: 0, z0: D - EXT, x1: W, z1: D,
    notes: 'Existing concrete block, raised 37″ with new block; all openings new. ⚠ Lintels and the join to the new courses to be designed.',
    openings: [
      win('S1', 30, 48, 'Primary bedroom.'),
      win('S2', 100, 48, 'Primary bedroom.'),
      door('D1', 176, 'west', 'Front door, into the entry at the living area: full-lite glass in a fiberglass border.'),
      { id: 'SL', type: 'door', door: 'slider', at: 270, width: 72, height: 84, notes: '6′-0″ sliding glass door from the dining area to the yard.' },
      win('S3', 392, 48, 'Kitchen.'),
    ] },
  { id: 'West wall', exterior: true, inside: 'east', x0: 0, z0: EXT, x1: EXT, z1: D - EXT,
    notes: 'Existing concrete block, the west gable end; the primary bed stands against it (no window). The electric meter is on its outside face.' },
  { id: 'East wall', exterior: true, inside: 'west', x0: W - EXT, z0: EXT, x1: W, z1: D - EXT,
    notes: 'Existing concrete block; the kitchen runs along it, under a wide window.',
    openings: [
      { id: 'E1', type: 'window', at: 86 - EXT, width: 96, bottom: HEAD - 44, height: 44, grid: [3, 1], notes: 'Over the kitchen sink: three lights, sill 3′-8″ up, over the backsplash.' },
    ] },
  // the primary suite
  { id: 'Primary suite east wall', inside: 'west', x0: SUITE, z0: EXT, x1: SUITE + P, z1: D - EXT, materials: ['drywall'],
    notes: 'Between the primary suite and the great room (and the foot of the stair).',
    openings: [
      { id: 'Bath 1 door (great room)', type: 'door', door: 'pocket', hinge: 'north', at: 62 - EXT, width: 28, height: 84, notes: 'Pocket door from the living area, so bath 1 is reached without going through a bedroom.' },
      { id: 'Primary bedroom door', type: 'door', door: 'swing', hinge: 'south', at: 186 - EXT, width: 32, height: 84, notes: 'From the entry, by the front door.' },
    ] },
  { id: 'Primary bedroom north wall', inside: 'south', x0: EXT, z0: BED_N, x1: SUITE, z1: BED_N + P, materials: ['drywall'],
    openings: [
      { id: 'Closet door', type: 'door', door: 'pocket', hinge: 'east', at: 40 - EXT, width: 28, height: 84, notes: 'Pocket door from the bedroom to the walk-in closet.' },
      { id: 'Bath 1 door (bedroom)', type: 'door', door: 'pocket', hinge: 'east', at: 129 - EXT, width: 28, height: 84, notes: 'Pocket door from the primary bedroom into bath 1.' },
    ] },
  { id: 'Bath | closet wall', inside: 'west', x0: BATH_E, z0: EXT, x1: BATH_E + P, z1: BED_N, materials: ['drywall'] },
];

const LIVING_LIGHTS = [[188, 80], [228, 80], [188, 140], [228, 140], [188, 200], [228, 200]];
v11.rooms = [
  { name: 'Primary bedroom', x0: EXT, z0: BED_N + P, x1: SUITE, z1: D - EXT, views: { eye: { pos: [150, 62, 200], target: [20, 40, 160] } },
    notes: 'Windows S1 and S2 to the south, the bed against the west wall; the walk-in closet and bath 1 off its north side; door from the entry.' },
  { name: 'Walk-in closet', x0: EXT, z0: EXT, x1: BATH_E, z1: BED_N, lights: [[30, 54], [74, 54]], notes: 'Hanging and shelves along the north and west walls; pocket door from the bedroom.' },
  { name: 'Bath 1', x0: BATH_E + P, z0: EXT, x1: SUITE, z1: BED_N, floor: 'tile', lights: [[132, 30], [132, 80]],
    notes: 'Shared: one pocket door from the living area and one from the primary bedroom, so it serves the first floor without going through a bedroom. Walk-in shower across the north end under high window N1, toilet and vanity with an LED mirror along the west wall.' },
  { name: 'Great room', x0: SUITE + P, z0: EXT, x1: W - EXT, z1: D - EXT, labelAt: [300, 180], lights: LIVING_LIGHTS,
    views: { eye: { pos: [178, 62, 196], target: [470, 150, 110] } },
    notes: 'Kitchen, dining and living as one open space. The living area is under the second floor (9′-0″ ceiling) by the entry; east of it the dining area and the kitchen are open to the roof: a double-height room under the vaulted ceiling, about 23′ high at the ridge, with high windows north and south and a glass wall in the east gable. The stair climbs along the north wall.' },
];

// the existing service, meter and outlets stay where they are (from version 1)
const keep = v1.fixtures.filter((f) => f.id === 'METER' || f.id.startsWith('⌽')).map((f) => ({ ...f, bottom: f.bottom - RAISE })); // (heights from the raised floor)
v11.fixtures = [
  ...keep,
  // canopies: one along the south side over the front door and the slider, one over the back door
  { id: 'Awning', type: 'Canopy (south side)', kind: 'awning', x: 164, z: D, width: 188, depth: 42, facing: 'south', bottom: 96, thickness: 8, slope: 3 / 12, rodTop: 134, materials: ['awning'],
    notes: 'Over the front door D1 and the sliding door: 15′-8″ long, 3′-6″ deep, underside 8′-0″ up, top sloped 3-in-12, standing-seam metal to match the roof, cedar slat soffit with LED downlights, tie rods to the wall.' },
  { id: 'Awning (north)', type: 'Canopy (back door)', kind: 'awning', x: 388, z: -42, width: 60, depth: 42, facing: 'north', bottom: 96, thickness: 8, slope: 3 / 12, rodTop: 134, materials: ['awning'],
    notes: 'Over the back door D2, matching the south canopy.' },

  // ---- kitchen: one run along the east wall, an island with the cooktop ----
  { id: 'Kitchen run', type: 'Kitchen cabinets', kind: 'kitchenRun', x: W - EXT - 25.5, z: EXT, width: D - 2 * EXT, depth: 25.5, facing: 'west', label: 'Kitchen',
    parts: [{ kind: 'fridge', width: 36 }, { kind: 'pantry', width: 24 }, { kind: 'drawers', width: 18 }, { kind: 'dishwasher', width: 24 }, { kind: 'sink', width: 36 },
      { kind: 'base', width: 30 }, { kind: 'drawers', width: 30 }, { kind: 'oven', width: D - 2 * EXT - 198 }],
    notes: 'The full length of the east wall: refrigerator and pantry at the north end by the back door, the sink under window E1 with the dishwasher beside it, and a wall oven tower in the south-east corner. Natural maple flat panels, white quartz; no uppers (open shelving can go either side of the window).' },
  { id: 'Island', type: 'Kitchen island', kind: 'island', x: 362.875, z: 70, width: 96, depth: 42, facing: 'west', cooktop: true, seats: 3,
    notes: '8′-0″ × 3′-6″, 3′-6″ clear of the run: induction cooktop with a downdraft vent (no hood in the double-height room), stools on the west side.' },
  { id: 'Island pendants', type: 'LED pendant lights', kind: 'pendants', x: 377, z: 76, width: 14, depth: 84, facing: 'east', count: 3, bottom: 74, ceiling: 256, label: false,
    notes: 'Hung on long cords from the vaulted ceiling.' },
  { id: 'Plumbing chase', type: 'Plumbing chase', kind: 'box', x: 225.4, z: 225.5, width: 10, depth: D - EXT - 225.5, height: 108, bottom: 0, label: false,
    notes: 'Drywall chase on the south wall between the front door and the slider, 10″ × 7⅜″, for the 3″ stack from bath 2 and the laundry; mineral wool round the pipe for noise.' },
  { id: 'Crawl space hatch', type: 'Floor access hatch', kind: 'box', x: crawl.hatch.x0, z: crawl.hatch.z0, width: crawl.hatch.x1 - crawl.hatch.x0, depth: crawl.hatch.z1 - crawl.hatch.z0, height: 0.2, bottom: 0, color: '#a98757', label: false,
    notes: 'Insulated, gasketed lift-out hatch in the walk-in closet floor, 30½″ × 26″ clear (18″ × 24″ is the least allowed).' },
  { id: 'Crawl space door', type: 'Exterior crawl space access door', kind: 'box', x: 222, z: -1.6, width: 36, depth: 1.6, height: 28, bottom: -RAISE + 0.5, color: '#1d1f1e', label: false,
    notes: 'Insulated, weathertight door through the block on the north side, 3′-0″ × 2′-4″, for bringing in the air handler and pipe and working on them. ⚠ Needs a lintel.' },
  // ---- dining, by the sliding door ----
  { id: 'Dining table', type: 'Dining table', kind: 'diningTable', x: 264, z: 116, width: 66, depth: 38, facing: 'south', chairs: 6, label: false },
  { id: 'Dining pendant', type: 'LED pendant light', kind: 'pendants', x: 267, z: 128, width: 60, depth: 14, count: 1, bottom: 70, ceiling: 268, linear: true, label: false },
  // ---- living, under the second floor by the entry, looking into the great room ----
  // (south of the door into bath 1)
  { id: 'Rug', type: 'Rug', kind: 'rug', x: 168, z: 88, width: 80, depth: 104, label: false },
  { id: 'Sofa', type: 'Sofa', kind: 'sofa', x: 168, z: 96, width: 90, depth: 38, facing: 'east', label: false },
  { id: 'Coffee table', type: 'Coffee table', kind: 'coffeeTable', x: 216, z: 116, width: 50, depth: 26, facing: 'west', label: false },
  // ---- the primary suite ----
  { id: 'Bed (primary)', type: 'Queen bed', kind: 'bed', x: EXT, z: 140, width: 60, depth: 80, facing: 'east', label: false },
  ...[122, 200].map((z) => ({ id: `Nightstand primary ${z}`, type: 'Nightstand', kind: 'nightstand', x: EXT, z, width: 16, depth: 18, facing: 'east', label: false })),
  { id: 'Dresser (primary)', type: 'Dresser', kind: 'tvConsole', x: SUITE - 18, z: 118, width: 54, depth: 18, facing: 'west', tv: false, label: false },
  { id: 'Shower (bath 1)', type: 'Walk-in shower', kind: 'shower', x: BATH_E + P, z: EXT, width: SUITE - BATH_E - P, depth: 36, facing: 'south', label: false },
  { id: 'Toilet (bath 1)', type: 'Toilet', kind: 'toilet', x: BATH_E + P, z: 49.2, width: 19, depth: 28, facing: 'east', label: false },
  { id: 'Vanity (bath 1)', type: 'Vanity', kind: 'vanity', x: BATH_E + P, z: 74, width: 27, depth: 21, facing: 'east', mirror: 'led', label: false },
  { id: 'Wardrobe (closet)', type: 'Closet: hanging and shelves', kind: 'wardrobe', x: EXT, z: EXT, width: BATH_E - EXT, depth: 24, facing: 'south', label: false },
  { id: 'Wardrobe (closet, west)', type: 'Closet: shelves', kind: 'wardrobe', x: EXT, z: EXT + 30, width: 60, depth: 18, facing: 'east', height: 84, label: false },
];

// the stair: along the north wall of the great room, open on its south side
v11.stairs = [
  { id: 'Stair', along: 'x', z0: ST.z0, z1: ST.z1, bottom: ST.bottom, top: ST.top, rise: UP, risers: 16, rail: 'south',
    notes: 'Along the north wall of the great room, climbing west from the dining area to the hall upstairs: open risers, white oak treads, black steel stringers and handrail on the open side, LED strip under each tread. Open to the roof over most of its length.' },
];
// ---------- porch and steps: the floor is 41″ above the ground ----------
// each platform is 7″ below the door sill and 34″ above the ground, so its open edges need a
// railing; five 6¾″ risers down to the ground (the south steps run the porch's full width)
const PF = -7, GR = v11.grade;
const south = flight({ id: 'South', at: [258, D + 54], dir: [0, 1], width: 188, top: PF, grade: GR, n: 5 });
const north = flight({ id: 'North', at: [418, -42], dir: [0, -1], width: 60, top: PF, grade: GR, n: 5 });
v11.stoneSteps = [
  { id: 'South porch', type: 'Porch platform', material: 'deck', materials: ['raisedPorch'], box: [164, D + OUT, 352, D + 54], top: PF,
    notes: 'One platform for the front door and the slider, 15′-8″ × 4′-0¾″, 7″ below the sills. The sewer runs under it at x = 20′-0″: a framed platform, its footings kept 3′ either side of the pipe, so the line can still be dug up. ⚠ Assumed ground level.' },
  ...south.steps,
  { id: 'North stoop', type: 'Stoop', material: 'deck', materials: ['raisedPorch'], box: [388, -42, 448, -OUT], top: PF, notes: 'At the back door, 5′-0″ × 3′-0¾″, 7″ below the sill.' },
  ...north.steps,
];
v11.handrails = [...south.rails, ...north.rails];
const railing = (id, from, to) => ({ id, style: 'rail', from, to, base: PF, height: 36, notes: 'Black steel railing, 36″ high: the platform is more than 30″ above the ground.' });
v11.guards = [
  railing('Porch railing (west)', [166, D + OUT + 2], [166, D + 54]), railing('Porch railing (east)', [350, D + OUT + 2], [350, D + 54]),
  railing('Stoop railing (west)', [390, -42], [390, -OUT - 2]), railing('Stoop railing (east)', [446, -42], [446, -OUT - 2]),
];
v11.beams = []; v11.vaults = []; v11.ceilings = []; v11.slopes = []; v11.decks = [];

// ---------- second floor ----------
const U = v11.upper;
U.footprint = [[0.5, 0.5, VOID, D - 0.5]]; // the floor deck: the west end only
U.floorFraming = { ...U.floorFraming, x1: VOID,
  notes: U.floorFraming.notes + ' Version 11: the floor covers the west 20′-10″ only; its east edge, along the great room, is a doubled rim joist carried on the block walls.' };
// (sides: which edges get a drywall face below the floor; none where two openings meet over
// the stair, so nothing drops into its headroom)
U.floorHoles = [
  { x0: ST.top, z0: EXTU, x1: VOID, z1: ST.z1, sides: ['west', 'south'] }, // over the top of the stair
  { x0: VOID, z0: EXTU, x1: W - EXTU, z1: ST.z1, sides: [] }, // the great room, open to the roof: beside the stair opening
  { x0: VOID, z0: ST.z1, x1: W - EXTU, z1: D - EXTU, sides: ['west'] }, // and the rest
];
U.roofCeilings = [{ x0: 0, z0: 0, x1: W, z1: D, id: 'Vaulted ceiling', materials: ['drywallCeiling'] }];
U.ceilingNotes = `Vaulted throughout: 9′-0″ at the north and south walls upstairs, rising with the ${PITCH * 12}-in-12 roof to about 12′-11″ under the ridge; over the great room that is about 23′ above the first floor.`;
insulateRoof(v11);
U.skylights = [[50, 30, 74, 70], [50, 170, 74, 210], [196, 62, 220, 102]]; // bedrooms 2 and 3, bath 2
U.walls = [
  // outside walls, the full length (over the great room they are its upper walls)
  { id: 'North wall (2nd floor)', exterior: true, inside: 'south', x0: 0, z0: 0, x1: W, z1: EXTU,
    openings: [
      { id: 'U1', type: 'window', at: 128, width: 30, bottom: 36, height: 48, notes: 'Hall, at the top of the stair.' },
      { id: 'U2', type: 'window', at: 190, width: 40, bottom: 30, height: 60, notes: 'Over the stair.' },
      { id: 'U3', type: 'window', at: 290, width: 60, bottom: 18, height: 72, notes: 'Great room: high window, two storeys up.' },
      { id: 'U4', type: 'window', at: 380, width: 60, bottom: 18, height: 72, notes: 'Great room: high window, over the kitchen.' },
    ] },
  { id: 'South wall (2nd floor)', exterior: true, inside: 'north', x0: 0, z0: D - EXTU, x1: W, z1: D,
    openings: [
      { id: 'U5', type: 'window', at: 128, width: 30, bottom: 36, height: 48, notes: 'Hall, south end.' },
      { id: 'U6', type: 'window', at: 190, width: 30, bottom: 48, height: 36, notes: 'Laundry, over the washer and dryer.' },
      { id: 'U7', type: 'window', at: 280, width: 60, bottom: 18, height: 72, notes: 'Great room: high window over the dining area.' },
      { id: 'U8', type: 'window', at: 380, width: 60, bottom: 18, height: 72, notes: 'Great room: high window, over the kitchen.' },
    ] },
  { id: 'West wall (2nd floor)', exterior: true, inside: 'east', x0: 0, z0: EXTU, x1: EXTU, z1: D - EXTU,
    openings: [
      { id: 'U9', type: 'window', at: 30 - EXTU, width: 48, bottom: 24, height: 72, notes: 'Bedroom 2 (egress).' },
      { id: 'U10', type: 'window', at: 158 - EXTU, width: 48, bottom: 24, height: 72, notes: 'Bedroom 3 (egress).' },
    ] },
  { id: 'East wall (2nd floor)', exterior: true, inside: 'west', x0: W - EXTU, z0: EXTU, x1: W, z1: D - EXTU,
    openings: [
      { id: 'U11', type: 'window', kind: 'Window wall', at: 31.75, width: 164, bottom: 12, height: 96, grid: [4, 1], notes: 'The great room\'s glass wall in the east gable, over the kitchen: four lights, 13′-8″ × 8′-0″.' },
    ] },
  // inside walls
  { id: 'Bedrooms east wall (2nd floor)', inside: 'west', x0: UB, z0: EXTU, x1: UB + P, z1: D - EXTU,
    openings: [
      { id: 'BR2 door', type: 'door', door: 'pocket', hinge: 'north', at: 70 - EXTU, width: 32, height: 84, notes: 'Pocket door from the hall.' },
      { id: 'BR3 door', type: 'door', door: 'pocket', hinge: 'south', at: 140 - EXTU, width: 32, height: 84, notes: 'Pocket door from the hall.' },
    ] },
  { id: 'Bedroom 2 | 3 wall', inside: 'north', x0: EXTU, z0: 118, x1: UB, z1: 118 + P },
  { id: 'Hall east wall (2nd floor)', inside: 'west', x0: HALL_E, z0: ST.z1, x1: HALL_E + P, z1: D - EXTU,
    openings: [
      { id: 'Bath 2 door', type: 'door', door: 'pocket', hinge: 'north', at: 100 - ST.z1, width: 28, height: 84, notes: 'Pocket door from the hall.' },
      { id: 'Laundry door', type: 'door', door: 'pocket', hinge: 'south', at: 160 - ST.z1, width: 28, height: 84, notes: 'Pocket door from the hall.' },
    ] },
  { id: 'Stairwell south wall (2nd floor)', inside: 'south', x0: HALL_E, z0: ST.z1, x1: VOID, z1: ST.z1 + P, notes: 'Along the stair, between it and bath 2.' },
  { id: 'Bath 2 | laundry wall', inside: 'north', x0: HALL_E + P, z0: BATH2_S, x1: VOID - P, z1: BATH2_S + P },
  { id: 'Great room wall (2nd floor)', inside: 'west', x0: VOID - P, z0: ST.z1 + P, x1: VOID, z1: D - EXTU,
    notes: 'The east side of bath 2 and the laundry, facing the great room (drywall both sides).' },
];
U.rooms = [
  { name: 'Bedroom 2', x0: EXTU, z0: EXTU, x1: UB, z1: 118, views: { eye: { pos: [110, 62, 110], target: [20, 40, 20] } },
    notes: 'Vaulted ceiling with a skylight, window U9 to the west (egress), wardrobe; pocket door from the hall.' },
  { name: 'Bedroom 3', x0: EXTU, z0: 118 + P, x1: UB, z1: D - EXTU, views: { eye: { pos: [110, 62, 130], target: [20, 40, 225] } },
    notes: 'Vaulted ceiling with a skylight, window U10 to the west (egress), wardrobe; pocket door from the hall.' },
  { name: 'Hall', x0: UB + P, z0: EXTU, x1: HALL_E, z1: D - EXTU, lights: [[143, 30], [143, 90], [143, 150], [143, 210]],
    notes: 'From the top of the stair to bedrooms 2 and 3, bath 2 and the laundry; windows U1 and U5 at its ends.' },
  { name: 'Bath 2', x0: HALL_E + P, z0: ST.z1 + P, x1: VOID - P, z1: BATH2_S, lights: [[190, 80], [225, 115]],
    notes: 'Tub with a shower across the north end, toilet and vanity with an LED mirror along the south (wet) wall; a skylight (no outside wall); pocket door from the hall.' },
  { name: 'Laundry', x0: HALL_E + P, z0: BATH2_S + P, x1: VOID - P, z1: D - EXTU, lights: [[205, 190]],
    notes: 'Washer and dryer under a folding counter, window U6 over them; pocket door from the hall.' },
  // the great room's upper half: no floor (it is open below); its lights are on the vaulted ceiling
  { name: 'Great room (open above)', x0: VOID, z0: EXTU, x1: W - EXTU, z1: D - EXTU, label: false, menu: false, lightSpacing: 72 },
];
U.fixtures = [
  // bedroom 2: full bed against the north wall, wardrobe in the south-west corner
  { id: 'Bed (BR2)', type: 'Full bed', kind: 'bed', x: 34, z: EXTU, width: 54, depth: 75, facing: 'south', label: false },
  ...[18, 88].map((x) => ({ id: `Nightstand BR2 ${x}`, type: 'Nightstand', kind: 'nightstand', x, z: EXTU, width: 16, depth: 18, facing: 'south', label: false })),
  { id: 'Wardrobe (BR2)', type: 'Wardrobe', kind: 'wardrobe', x: EXTU, z: 82, width: 36, depth: 24, facing: 'east', label: false },
  // bedroom 3: the same, mirrored
  { id: 'Bed (BR3)', type: 'Full bed', kind: 'bed', x: 34, z: D - EXTU - 75, width: 54, depth: 75, facing: 'north', label: false },
  ...[18, 88].map((x) => ({ id: `Nightstand BR3 ${x}`, type: 'Nightstand', kind: 'nightstand', x, z: D - EXTU - 18, width: 16, depth: 18, facing: 'north', label: false })),
  { id: 'Wardrobe (BR3)', type: 'Wardrobe', kind: 'wardrobe', x: EXTU, z: 122.5, width: 36, depth: 24, facing: 'east', label: false },
  // bath 2
  // (tub, toilet and vanity placed so their drains fall in one joist bay: see crawl11.js)
  { id: 'Tub (bath 2)', type: 'Tub with shower', kind: 'tub', x: VOID - P - 63, z: ST.z1 + P, width: 60, depth: 30, facing: 'south', label: false },
  { id: 'Tub ledge', type: 'Tiled ledge', kind: 'box', x: VOID - P - 3, z: ST.z1 + P, width: 3, depth: 30, height: 20, bottom: 0, label: false, notes: '3″ ledge at the end of the tub, which brings its drain clear of the floor joist.' },
  { id: 'Toilet (bath 2)', type: 'Toilet', kind: 'toilet', x: 220.9, z: BATH2_S - 28, width: 19, depth: 28, facing: 'north', label: false },
  { id: 'Vanity (bath 2)', type: 'Vanity', kind: 'vanity', x: 176, z: BATH2_S - 22, width: 36, depth: 22, facing: 'north', mirror: 'led', label: false },
  // laundry
  { id: 'Washer & dryer', type: 'Washer and dryer, folding counter over', kind: 'washerDryer', x: HALL_E + P, z: D - EXTU - 30, width: 54, depth: 30, facing: 'north', label: 'W/D' },
  { id: 'Plumbing chase (laundry)', type: 'Plumbing chase', kind: 'box', x: 223.9, z: 226.5, width: 13, depth: D - EXTU - 226.5, height: 108, bottom: 0, label: false, notes: 'Drywall chase for the 3″ stack vent and the washer\'s standpipe; the washer box is on its west side.' },
];
U.guards = [];
U.stairLabel = { text: 'DN →', at: [180, 28] };

// heating, cooling and hot water
// rigid insulation outside the block, behind the siding
wrapOutside(v11, { high: OUT });
v11.insulationView = insulationView({ coat: 34, foam1: 78, foam2: 146, strips: 206, cross: 284, face: 393 }, [28, 268], { coat: 46, foam1: 64, foam2: 84, strips: 106, cross: 190, face: 236 });
{ const cd = v11.fixtures.find((f) => f.id === 'Crawl space door'); cd.z -= OUT; cd.depth += OUT; }
heat11(v11, { out: OUT, roofAt: layout.roofAt, coverColor: '#e2e0da' });

export default v11;
