import base from './southStairPlan.js';

// ============================================================================
//  3088 DELPS — VERSION 6. The south stair plan (rooms/southStairPlan.js) with its stair reversed:
//  • first floor as the base plan, but bedroom 1 is 12′-0″ wide and the stair along the
//    south wall now starts beside
//    side door D3 (the door by bath 1) and climbs east, arriving upstairs at the east end;
//  • second floor: the screened patio at the west end (12′-6″ × 20′); east of it,
//    bath 2 next to the patio, then bedrooms 2 and 3 side by side along the north side, a hall from the patio door
//    along the north side of the stairwell to the landing at the top of the stair, and
//    the laundry in the south-east corner off the landing.
//  Inches, plan directions, as in building.js.
// ============================================================================

const v6 = structuredClone(base);
v6.id = 'building-v6';
v6.name = '3088 Delps · Version 6';
v6.versionLabel = 'Version 6';

const W = 480, D = 240.5, EXTU = 6.5, UH = base.upper.height;
const P = 4.5;
// the stair, reversed: bottom riser at x 198 by door D3, climbing east to x 348
const S = { bottom: 186, top: 336 }; // moved 12″ west (left on the plan) from the base plan's reversed position
// upstairs: the opening over the stair, as far as headroom needs
const WELL = { x0: 212, z0: 190, x1: S.top, z1: D - EXTU }; // to within 27″ of the bottom riser: 6′-8″ headroom

// ---------- first floor: as the base plan, the stair reversed ----------
v6.stairs = [{
  ...v6.stairs[0], bottom: S.bottom, top: S.top,
  notes: 'Along the south wall: starts beside side door D3, by bath 1, and climbs east to the second floor. Open risers, white oak treads, black steel stringers and handrail, LED strip under each tread.',
}];
const kdl = v6.rooms.find((r) => r.name === 'Kitchen, dining & living');
kdl.notes = kdl.notes.replace('the stair along the south wall,', 'the stair along the south wall (starting by door D3 and climbing east),');

// bedroom 1 narrowed to 12′-0″ east–west (the base plan has it 15′-8⅞″): its east wall moves
// west and the open space takes the difference
const EXT = 7.625, BR_E = EXT + 144, BR_OLD = 196.5;
const wall = (id) => v6.walls.find((w) => w.id === id);
Object.assign(wall('Bedroom 1 east wall'), { x0: BR_E, x1: BR_E + P });
wall('Bedroom 1 south wall').x1 = BR_E + P;
const br1 = v6.rooms.find((r) => r.name === 'Bedroom 1');
Object.assign(br1, { x1: BR_E, views: { eye: { pos: [140, 62, 128], target: [30, 36, 40] } },
  notes: br1.notes.replace('As on the third sketch.', 'Narrowed to 12′-0″ east–west in this version.') });
kdl.except = kdl.except.map((e) => (e.x1 === BR_OLD + P ? { ...e, x1: BR_E + P } : e));
const fx = (id) => v6.fixtures.find((f) => f.id === id);
fx('TV console').x = BR_E + P;
fx('Bed (BR1)').x = 54;
fx('Nightstand BR1 72').x = 36;
fx('Nightstand BR1 152').x = 116;
Object.assign(fx('Closet (BR1)'), { x: BR_E - 24, z: 24, width: 78 }); // clear of the bedroom door's swing
// bath 1: the toilet on the south wall (where the base plan has the vanity) and the vanity on
// the north wall, west of the sliding door into bedroom 1
Object.assign(fx('Vanity (bath 1)'), { x: 14, z: 150, width: 40, depth: 21, facing: 'south', mirror: 'led' });
Object.assign(fx('Toilet (bath 1)'), { x: 62.5, z: D - EXT - 28, facing: 'north' });
const bath1 = v6.rooms.find((r) => r.name === 'Bath 1');
bath1.views = { eye: { pos: [95, 62, 222], target: [25, 40, 150] } };
bath1.notes = 'Corner shower, the vanity with an LED mirror on the north wall beside the sliding door into bedroom 1, and the toilet on the south wall under window S1; pocket doors from the entry and into bedroom 1.';


// The patio takes the west 12′-6″; the rooms run east of it, round the stairwell: bath 2
// next to the patio, then bedrooms 2 and 3 side by side along the north side, a hall along the north side of the stairwell
// from the patio door (west) to the landing at the top of the stair (east), and the
// laundry in the south-east corner off the landing.
const U = v6.upper;
const PX = 150; // the patio's east side: the wall between it and the house
const RS = 150; // south side of the rooms along the north (north face of their wall)
const BA = 216; // bath 2 west of this, next to the patio
const B2 = 344.75; // bedroom 2 from BA to here, bedroom 3 east of it (side by side)
const LX = 396; // the landing's east side: the laundry is east of it
U.floorHoles = [WELL];
U.roofCeilings = [
  { x0: 0, z0: 0, x1: PX, z1: D, id: 'Patio ceiling', type: 'Porch ceiling', material: 'wood', materials: ['porchCeiling'], notes: 'Tongue-and-groove cedar boards following the roof.' },
  { x0: PX, z0: 0, x1: W, z1: D, id: 'Vaulted ceiling', materials: ['drywallCeiling'] },
];
const screen = (w) => {
  const L = w.inside === 'west' || w.inside === 'east' ? w.z1 - w.z0 : w.x1 - w.x0, post = 5.5, n = L > 200 ? 4 : L > 120 ? 3 : 2, bay = (L - (n + 1) * post) / n;
  return { ...w, exterior: true, bothOut: true, materials: ['porchWall'], notes: 'Screened: a 36″ wall (the guard) with insect screen above it, between posts, up to the roof beam.',
    openings: Array.from({ length: n }, (_, i) => ({ id: `${w.id} screen ${i + 1}`, type: 'screen', at: post + i * (bay + post), width: bay, bottom: 36, height: UH - 36 - 6, materials: ['screen'] })) };
};
U.walls = [
  // outside walls of the rooms
  { id: 'North wall (2nd floor)', exterior: true, inside: 'south', x0: PX, z0: 0, x1: W, z1: EXTU,
    openings: [
      { id: 'U3', type: 'window', at: 22, width: 30, bottom: 60, height: 30, notes: 'Bath 2: high window, obscure glass.' },
      { id: 'U1', type: 'window', at: 110, width: 48, bottom: 24, height: 72, notes: 'Bedroom 2: tall window (egress).' },
      { id: 'U2', type: 'window', at: 240, width: 48, bottom: 24, height: 72, notes: 'Bedroom 3: tall window (egress).' },
    ] },
  { id: 'South wall (2nd floor)', exterior: true, inside: 'north', x0: PX, z0: D - EXTU, x1: W, z1: D,
    openings: [
      { id: 'U4', type: 'window', at: 20, width: 36, bottom: 36, height: 60, notes: 'Hall, by the patio door.' },
      { id: 'U9', type: 'window', at: 205, width: 36, bottom: 36, height: 60, notes: 'On the landing at the top of the stair.' },
      { id: 'U5', type: 'window', at: 268, width: 30, bottom: 54, height: 30, notes: 'Laundry: high window.' },
    ] },
  { id: 'East wall (2nd floor)', exterior: true, inside: 'west', x0: W - EXTU, z0: EXTU, x1: W, z1: D - EXTU,
    openings: [
      { id: 'U6', type: 'window', at: 50, width: 48, bottom: 24, height: 72, notes: 'Bedroom 3.' },
    ] },
  { id: 'Patio wall', exterior: true, inside: 'east', x0: PX, z0: EXTU, x1: PX + EXTU, z1: D - EXTU, notes: 'Between bath 2 and the hall and the screened patio.',
    openings: [
      { id: 'U8', type: 'window', at: 46, width: 36, bottom: 60, height: 30, notes: 'Bath 2: high window onto the screened patio, obscure glass.' },
      { id: 'U7', type: 'door', door: 'swing', hinge: 'south', swing: 'out', lites: 1, at: 175 - EXTU, width: 36, height: 84,
        notes: 'Single glass door out to the screened patio at the west end of the hall; swings out onto the patio.' },
    ] },
  // the screened patio
  screen({ id: 'Patio north side', inside: 'south', x0: 0, z0: 0, x1: PX, z1: EXTU }),
  screen({ id: 'Patio west side', inside: 'east', x0: 0, z0: EXTU, x1: EXTU, z1: D - EXTU }),
  screen({ id: 'Patio south side', inside: 'north', x0: 0, z0: D - EXTU, x1: PX, z1: D }),
  // inside walls
  { id: 'Rooms south wall (2nd floor)', inside: 'north', x0: PX + EXTU, z0: RS, x1: W - EXTU, z1: RS + P,
    openings: [
      { id: 'Bath 2 door', type: 'door', door: 'swing', hinge: 'east', at: 22, width: 28, height: 84, notes: 'From the hall by the patio door, swinging into the bath.' },
      { id: 'BR2 door', type: 'door', door: 'pocket', hinge: 'west', at: 290 - PX - EXTU, width: 32, height: 84, notes: 'Pocket door from the hall.' },
      { id: 'BR3 door', type: 'door', door: 'pocket', hinge: 'east', at: 352 - PX - EXTU, width: 32, height: 84, notes: 'Pocket door from the landing.' },
    ] },
  { id: 'Bath 2 | bedroom 2 wall', inside: 'west', x0: BA, z0: EXTU, x1: BA + P, z1: RS },
  { id: 'Bedroom 2 | bedroom 3 wall', inside: 'west', x0: B2, z0: EXTU, x1: B2 + P, z1: RS },
  { id: 'Laundry west wall', inside: 'east', x0: LX, z0: RS + P, x1: LX + P, z1: D - EXTU,
    openings: [
      { id: 'Laundry door', type: 'door', door: 'swing', hinge: 'south', at: 4, width: 30, height: 84, notes: 'From the landing into the laundry.' },
    ] },
];
U.rooms = [
  { name: 'Bath 2', x0: PX + EXTU, z0: EXTU, x1: BA, z1: RS, lights: [[186, 30], [186, 100]], notes: 'Next to the screened patio: shower, toilet and vanity with an LED mirror; high windows U3 (north) and U8 (onto the patio).' },
  { name: 'Bedroom 2', x0: BA + P, z0: EXTU, x1: B2, z1: RS, views: { eye: { pos: [335, 62, 140], target: [230, 45, 40] } },
    notes: 'Vaulted ceiling, egress window U1 to the north, built-in wardrobe; pocket door from the hall. Side by side with bedroom 3.' },
  { name: 'Bedroom 3', x0: B2 + P, z0: EXTU, x1: W - EXTU, z1: RS, views: { eye: { pos: [360, 62, 140], target: [465, 45, 40] } },
    notes: 'Vaulted ceiling, egress window U2 to the north and U6 to the east, built-in wardrobe; pocket door from the landing.' },
  { name: 'Hall', x0: PX + EXTU, z0: RS + P, x1: LX, z1: D - EXTU, except: [WELL], menu: false, labelAt: [190, 196],
    lights: [[190, 175], [190, 215], [250, 172], [310, 172], [372, 172], [372, 212]],
    notes: 'From the glass door to the screened patio at the west end, along the north side of the stairwell (glass guard) to the landing at the top of the stair, with the bedrooms, bath 2 and the laundry off it.' },
  { name: 'Laundry', x0: LX + P, z0: RS + P, x1: W - EXTU, z1: D - EXTU, lights: [[437, 195]], notes: 'Washer and dryer under a folding counter, high window U5; door from the landing.' },
  { name: 'Screened patio', x0: EXTU, z0: EXTU, x1: PX, z1: D - EXTU, floor: 'tile', materials: ['patioFloor'], lightSpacing: 62,
    views: { eye: { pos: [140, 62, 225], target: [10, 40, 30] } },
    notes: 'At the west end, covered by the main roof and enclosed with insect screens above 36″ walls on the north, west and south. Porcelain pavers on a waterproof deck; cedar ceiling with LED lights.' },
];
U.fixtures = [
  // bath 2, next to the patio
  { id: 'Shower (bath 2)', type: 'Shower', kind: 'shower', x: PX + EXTU, z: EXTU, width: BA - PX - EXTU, depth: 36, facing: 'south', label: false },
  { id: 'Vanity (bath 2)', type: 'Vanity', kind: 'vanity', x: BA - 22, z: 58, width: 36, depth: 22, facing: 'west', mirror: 'led', label: false },
  { id: 'Toilet (bath 2)', type: 'Toilet', kind: 'toilet', x: PX + EXTU, z: 104, width: 19, depth: 28, facing: 'east', label: false },
  // bedroom 2
  // bedroom 2: the bed's head on the west wall, clear of the door (south wall, east end) and
  // the north window, a 3′-8″ walk along its foot; the wardrobe on the south wall, west of the door
  { id: 'Bed (BR2)', type: 'Queen bed', kind: 'bed', x: BA + P, z: 40, width: 60, depth: 80, facing: 'east', label: false },
  ...[22, 100].map((z) => ({ id: `Nightstand BR2 ${z}`, type: 'Nightstand', kind: 'nightstand', x: BA + P, z, width: 16, depth: 18, facing: 'east', label: false })),
  { id: 'Wardrobe (BR2)', type: 'Built-in wardrobe', kind: 'wardrobe', x: 238, z: RS - 24, width: 50, depth: 24, facing: 'north', label: false },
  // bedroom 3: the same, the bed's head on its west wall, leaving the east windows and the door
  // (south wall, west end) clear; the wardrobe on the south wall, east of the door
  { id: 'Bed (BR3)', type: 'Queen bed', kind: 'bed', x: B2 + P, z: 40, width: 60, depth: 80, facing: 'east', label: false },
  ...[22, 100].map((z) => ({ id: `Nightstand BR3 ${z}`, type: 'Nightstand', kind: 'nightstand', x: B2 + P, z, width: 16, depth: 18, facing: 'east', label: false })),
  { id: 'Wardrobe (BR3)', type: 'Built-in wardrobe', kind: 'wardrobe', x: 396, z: RS - 24, width: 60, depth: 24, facing: 'north', label: false },
  // laundry
  { id: 'Washer & dryer', type: 'Washer and dryer, folding counter over', kind: 'washerDryer', x: LX + P + 6, z: D - EXTU - 30, width: 56, depth: 30, facing: 'north', label: 'W/D' },
  // patio
  { id: 'Patio table', type: 'Outdoor dining table', kind: 'bistroTable', x: 40, z: 40, width: 60, depth: 36, facing: 'south', chairs: 4, label: false },
  { id: 'Outdoor sofa', type: 'Outdoor sofa', kind: 'sofa', x: 30, z: 196, width: 78, depth: 34, facing: 'north', light: true, label: false },
  { id: 'Lounge chair', type: 'Outdoor lounge chair', kind: 'loungeChair', x: 20, z: 128, width: 30, depth: 32, facing: 'east', label: false },
];
U.guards = [
  { id: 'Stair guard (north)', from: [WELL.x0, WELL.z0 - 0.5], to: [WELL.x1, WELL.z0 - 0.5], height: 42, notes: 'Glass guard along the stairwell, 42″ high.' },
  { id: 'Stair guard (west)', from: [WELL.x0 - 0.5, WELL.z0 - 0.5], to: [WELL.x0 - 0.5, WELL.z1], height: 42, notes: 'Glass guard across the west end of the stairwell, 42″ high.' },
];
U.stairLabel = { text: 'DN ←', at: [318, 212] };

U.skylights = [[270, 40, 294, 80], [399, 40, 423, 80]]; // a 2′ × 4′ skylight over each upstairs bedroom

export default v6;
