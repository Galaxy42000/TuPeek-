import v1 from './building.js';

// ============================================================================
//  The plan versions 5 to 10 start from (once version 3; it is not in the menu any more,
//  so this file is only a base: building5.js takes its patio, building6.js its whole
//  layout). The same block shell, roof, finishes and awnings as version 1
//  (rooms/building.js), with:
//  • the first floor from the owner's third sketch: the stair moved to run along the
//    south wall between doors D3 and D4, climbing west; bedroom 1 taking the space the
//    old stair had (with a built-in closet); bath 1 in the south-west corner with a
//    corner shower, toilet, vanity and a sliding door into bedroom 1; an L-shaped kitchen counter from the fridge
//    round to door D4, and an island;
//  • the second floor rearranged round the new stairwell: bedrooms 2 and 3 at the west
//    end, a hall from the stair landing along the stairwell to a glass door out to the
//    screened patio, and a large laundry and bath 2. The enclosed rooms reach 27′-0″ from the west end so the
//    stairwell (and the headroom over the stair) is inside them; the patio is 13′-0″.
//  Inches, plan directions, as in building.js.
// ============================================================================

const base = structuredClone(v1);
base.id = 'south-stair-plan';
base.name = '3088 Delps · South stair plan';
delete base.versionLabel;

const W = 480, D = 240.5, EXT = 7.625, P = 4.5, EXTU = 6.5, UP = v1.upper.floor, UH = v1.upper.height;
const SPLIT = 330; // enclosed rooms upstairs end here, the patio starts (past the stairwell)
// the stair: along the south wall, 3′-6″ wide, from its bottom riser at x 348 (by door D4)
// up westward to x 198: 16 risers of 7½″, 15 treads of 10″
const S = { z0: 190, z1: D - EXT, bottom: 348, top: 198 };
// the stairwell upstairs: over the stair as far as headroom needs (6′-8″ under the 9′ ceiling)
const WELL = { x0: S.top, z0: S.z0, x1: 321, z1: D - EXTU }; // to within 27″ of the bottom riser: 6′-8″ headroom
const BR_E = 196.5; // bedroom 1's east wall (west face)
const BR_S = 145.5; // bedroom 1's south wall (north face)
const BATH_E = 108; // bath 1's east wall (west face)

// ---------- first floor ----------
base.walls = [
  ...v1.walls.filter((w) => w.exterior),
  { id: 'Bedroom 1 east wall', inside: 'west', x0: BR_E, z0: EXT, x1: BR_E + P, z1: BR_S, materials: ['drywall'] },
  { id: 'Bedroom 1 south wall', inside: 'north', x0: EXT, z0: BR_S, x1: BR_E + P, z1: BR_S + P, materials: ['drywall'], notes: 'Between bedroom 1 and bath 1 and the entry.',
    openings: [
      { id: 'BR1 door', type: 'door', door: 'swing', hinge: 'east', at: 116 - EXT, width: 32, height: 84, notes: 'From the entry, swinging into the bedroom, as sketched.' },
      { id: 'Bath 1 sliding door', type: 'door', door: 'pocket', hinge: 'west', at: 62 - EXT, width: 30, height: 84, notes: 'Sliding (pocket) door between bath 1 and bedroom 1, where the sketch showed a second vanity.' },
    ] },
  { id: 'Bath 1 east wall', inside: 'west', x0: BATH_E, z0: BR_S + P, x1: BATH_E + P, z1: D - EXT, materials: ['drywall'],
    openings: [
      { id: 'Bath 1 door', type: 'door', door: 'pocket', hinge: 'north', at: 180 - BR_S - P, width: 28, height: 84, notes: 'Pocket door from the entry, as sketched.' },
    ] },
];
base.rooms = [
  { name: 'Bedroom 1', x0: EXT, z0: EXT, x1: BR_E, z1: BR_S, views: { eye: { pos: [138, 62, 128], target: [30, 36, 50] } },
    notes: 'Windows N1 and W1; a built-in closet along the east wall, where the stair was in version 1; a sliding door into bath 1. As on the third sketch.' },
  { name: 'Bath 1', x0: EXT, z0: BR_S + P, x1: BATH_E, z1: D - EXT, lights: [[40, 175], [75, 210]],
    notes: 'Corner shower, toilet and a vanity, windows W2 and S1; pocket doors from the entry and into bedroom 1.' },
  { name: 'Kitchen, dining & living', x0: BATH_E + P, z0: EXT, x1: W - EXT, z1: D - EXT, except: [{ x0: BATH_E + P, z0: EXT, x1: BR_E + P, z1: BR_S + P }],
    labelAt: [290, 110], views: { eye: { pos: [215, 62, 175], target: [455, 42, 60] } },
    notes: 'One open space, as on the third sketch: the entry at door D3, the stair along the south wall, the living area, and the kitchen at the east end: a counter from the refrigerator by door D1 along the north wall, down the east wall and round to door D4, and an island.' },
];
const ext = v1.fixtures.filter((f) => f.kind === 'box' || f.kind === 'awning'); // meter, outlets, awnings
base.fixtures = [
  ...ext,
  // kitchen
  { id: 'Refrigerator', type: 'Refrigerator', kind: 'kitchenRun', x: 350.5, z: EXT, width: 36, depth: 30, facing: 'south', label: 'Fridge', parts: [{ kind: 'fridge', width: 36 }] },
  { id: 'Kitchen counter (north)', type: 'Kitchen cabinets', kind: 'kitchenRun', x: 386.5, z: EXT, width: W - EXT - 386.5, depth: 25.5, facing: 'south', label: 'Kitchen counter',
    parts: [{ kind: 'drawers', width: 30 }, { kind: 'base', width: 30 }, { kind: 'base', width: W - EXT - 386.5 - 60 }], uppers: [[0, W - EXT - 386.5 - 25.5]],
    notes: 'From the refrigerator to the north-east corner, with upper cabinets.' },
  { id: 'Kitchen counter (east)', type: 'Kitchen cabinets', kind: 'kitchenRun', x: W - EXT - 25.5, z: EXT + 25.5, width: 207.4 - EXT - 25.5, depth: 25.5, facing: 'west', label: false,
    parts: [{ kind: 'drawers', width: 30 }, { kind: 'base', width: 207.4 - EXT - 25.5 - 150 }, { kind: 'dishwasher', width: 24 }, { kind: 'sink', width: 36 }, { kind: 'base', width: 30 }, { kind: 'drawers', width: 30 }],
    notes: 'Down the east wall, in front of the storefront glass, with the sink and dishwasher. The storefront sill is 3′-0″ up, at the counter top.' },
  { id: 'Kitchen counter (south)', type: 'Kitchen cabinets', kind: 'kitchenRun', x: 404, z: 207.4, width: W - EXT - 404, depth: 25.5, facing: 'north', label: false,
    parts: [{ kind: 'drawers', width: 30 }, { kind: 'base', width: W - EXT - 404 - 30 }], notes: 'The short return along the south wall to door D4, as sketched.' },
  { id: 'Island', type: 'Kitchen island', kind: 'island', x: 352, z: 88, width: 72, depth: 48, facing: 'west', cooktop: true, seats: 3,
    notes: 'Where the sketch shows a square: natural maple, white quartz top with waterfall ends, induction cooktop with a downdraft vent, seats on the west side. ⚠ Size scaled off the sketch.' },
  { id: 'Island pendants', type: 'LED pendant lights', kind: 'pendants', x: 369, z: 92, width: 14, depth: 64, facing: 'east', count: 3, bottom: 72, label: false },
  // living (no dining table in this version)
  { id: 'TV console', type: 'TV and console', kind: 'tvConsole', x: BR_E + P, z: 30, width: 72, depth: 16, facing: 'east', label: false },
  { id: 'Rug', type: 'Rug', kind: 'rug', x: 210, z: 20, width: 100, depth: 100, label: false },
  { id: 'Sofa', type: 'Sofa', kind: 'sofa', x: 268, z: 24, width: 84, depth: 38, facing: 'west', label: false },
  { id: 'Coffee table', type: 'Coffee table', kind: 'coffeeTable', x: 228, z: 46, width: 26, depth: 48, label: false },
  // bedroom 1
  // bed against the north wall (clear of the sliding door to the bath)
  { id: 'Bed (BR1)', type: 'Queen bed', kind: 'bed', x: 90, z: EXT, width: 60, depth: 80, facing: 'south', label: false },
  ...[72, 152].map((x) => ({ id: `Nightstand BR1 ${x}`, type: 'Nightstand', kind: 'nightstand', x, z: EXT, width: 16, depth: 18, facing: 'south', label: false })),
  { id: 'Closet (BR1)', type: 'Built-in closet', kind: 'wardrobe', x: BR_E - 24, z: 30, width: 96, depth: 24, height: 96, facing: 'west', label: false,
    notes: 'Where the old stair was drawn: a built-in closet along the east wall of the bedroom.' },
  // bath 1, as sketched
  { id: 'Shower (bath 1)', type: 'Corner shower', kind: 'cornerShower', x: EXT, z: D - EXT, corner: 'south-west', size: 36, label: false },
  { id: 'Toilet (bath 1)', type: 'Toilet', kind: 'toilet', x: EXT, z: 154, width: 19, depth: 28, facing: 'east', label: false },
  { id: 'Vanity (bath 1)', type: 'Vanity', kind: 'vanity', x: 52, z: D - EXT - 21, width: 40, depth: 21, facing: 'north', mirror: 'led', label: false },
];
base.stairs = [
  { id: 'Stair', along: 'x', z0: S.z0, z1: S.z1, bottom: S.bottom, top: S.top, rise: UP, risers: 16, rail: 'north',
    notes: 'Along the south wall, as on the third sketch: climbs west from beside door D4 to the second floor. Open risers, white oak treads, black steel stringers and handrail, LED strip under each tread.' },
];

// ---------- second floor ----------
const U = base.upper;
U.floorHoles = [WELL];
U.roofCeilings = [
  { x0: 0, z0: 0, x1: SPLIT, z1: D, id: 'Vaulted ceiling', materials: ['drywallCeiling'] },
  { x0: SPLIT, z0: 0, x1: W, z1: D, id: 'Patio ceiling', type: 'Porch ceiling', material: 'wood', materials: ['porchCeiling'], notes: 'Tongue-and-groove cedar boards following the roof.' },
];
const screened = [
  { id: 'Patio north side', inside: 'south', x0: SPLIT, z0: 0, x1: W, z1: EXTU },
  { id: 'Patio south side', inside: 'north', x0: SPLIT, z0: D - EXTU, x1: W, z1: D },
  { id: 'Patio east side', inside: 'west', x0: W - EXTU, z0: EXTU, x1: W, z1: D - EXTU },
].map((w) => {
  const L = w.inside === 'west' ? w.z1 - w.z0 : w.x1 - w.x0, post = 5.5, n = L > 200 ? 4 : 3, bay = (L - (n + 1) * post) / n;
  return { ...w, exterior: true, bothOut: true, materials: ['porchWall'], notes: 'Screened: a 36″ wall (the guard) with insect screen above it, between posts, up to the roof beam.',
    openings: Array.from({ length: n }, (_, i) => ({ id: `${w.id} screen ${i + 1}`, type: 'screen', at: post + i * (bay + post), width: bay, bottom: 36, height: UH - 36 - 6, materials: ['screen'] })) };
});
U.walls = [
  { id: 'North wall (2nd floor)', exterior: true, inside: 'south', x0: 0, z0: 0, x1: SPLIT, z1: EXTU,
    openings: [
      { id: 'U1', type: 'window', at: 30, width: 60, bottom: 24, height: 72, notes: 'Bedroom 2: tall window (egress).' },
      { id: 'U2', type: 'window', at: 212, width: 30, bottom: 54, height: 30, notes: 'Laundry: high window.' },
      { id: 'U3', type: 'window', at: 268, width: 36, bottom: 54, height: 30, notes: 'Laundry: high window over the washer and dryer.' },
    ] },
  { id: 'South wall (2nd floor)', exterior: true, inside: 'north', x0: 0, z0: D - EXTU, x1: SPLIT, z1: D,
    openings: [
      { id: 'U4', type: 'window', at: 80, width: 48, bottom: 24, height: 72, notes: 'Bedroom 3 (egress).' },
      { id: 'U5', type: 'window', at: 156, width: 36, bottom: 36, height: 60, notes: 'Over the stair landing.' },
    ] },
  { id: 'West wall (2nd floor)', exterior: true, inside: 'east', x0: 0, z0: EXTU, x1: EXTU, z1: D - EXTU,
    openings: [
      { id: 'U6', type: 'window', at: 150 - EXTU, width: 48, bottom: 24, height: 72, notes: 'Bedroom 3.' },
    ] },
  { id: 'Patio wall', exterior: true, inside: 'west', x0: SPLIT - EXTU, z0: EXTU, x1: SPLIT, z1: D - EXTU, notes: 'Between the laundry, bath 2 and the hall and the screened patio.',
    openings: [
      { id: 'U8', type: 'window', at: 95 - EXTU, width: 36, bottom: 60, height: 30, notes: 'Bath 2: high window onto the patio, obscure glass.' },
      { id: 'U7', type: 'door', door: 'swing', hinge: 'north', swing: 'out', lites: 1, at: 152 - EXTU, width: 36, height: 84,
        notes: 'Single glass door out to the screened patio, at the east end of the hall beside the stair opening; swings out onto the patio.' },
    ] },
  ...screened,
  // bedrooms
  { id: 'Bedrooms east wall (2nd floor)', inside: 'west', x0: 148, z0: EXTU, x1: 152.5, z1: D - EXTU,
    openings: [
      { id: 'BR2 door', type: 'door', door: 'pocket', hinge: 'north', at: 66 - EXTU, width: 32, height: 84, notes: 'Pocket door from the hall.' },
      { id: 'BR3 door', type: 'door', door: 'pocket', hinge: 'north', at: 196 - EXTU, width: 32, height: 84, notes: 'Pocket door from the stair landing.' },
    ] },
  { id: 'Bedroom wall (2nd floor)', inside: 'north', x0: EXTU, z0: 118, x1: 148, z1: 122.5 },
  // laundry and bath 2, east of the hall
  { id: 'Hall east wall (2nd floor)', inside: 'east', x0: 194.5, z0: EXTU, x1: 199, z1: 145.5,
    openings: [
      { id: 'Laundry door', type: 'door', door: 'swing', hinge: 'north', at: 15 - EXTU, width: 28, height: 84, notes: 'From the hall into the laundry.' },
    ] },
  { id: 'Laundry | bath wall', inside: 'north', x0: 199, z0: 60, x1: SPLIT - EXTU, z1: 64.5 },
  { id: 'Bath 2 south wall', inside: 'north', x0: 194.5, z0: 145.5, x1: SPLIT - EXTU, z1: 150,
    openings: [
      { id: 'Bath 2 door', type: 'door', door: 'swing', hinge: 'west', at: 10.5, width: 28, height: 84, notes: 'From the hall along the stairwell.' },
    ] },
];
U.rooms = [
  { name: 'Bedroom 2', x0: EXTU, z0: EXTU, x1: 148, z1: 118, views: { eye: { pos: [140, 62, 100], target: [20, 50, 30] } },
    notes: 'Vaulted ceiling, tall north window U1, built-in wardrobe; pocket door from the hall.' },
  { name: 'Bedroom 3', x0: EXTU, z0: 122.5, x1: 148, z1: D - EXTU, views: { eye: { pos: [140, 62, 135], target: [20, 50, 220] } },
    notes: 'Vaulted ceiling, windows U4 (south) and U6 (west), built-in wardrobe; pocket door from the stair landing.' },
  { name: 'Hall', x0: 152.5, z0: EXTU, x1: SPLIT - EXTU, z1: D - EXTU, except: [{ x0: 194.5, z0: EXTU, x1: SPLIT - EXTU, z1: 150 }], menu: false, labelAt: [173, 100],
    lights: [[173, 30], [173, 90], [173, 150], [173, 212], [225, 170], [285, 170]], notes: 'From the stair landing at the west end of the stairwell, north to the bedrooms, and east along the stairwell (glass guard) to bath 2 and the glass door out to the screened patio.' },
  { name: 'Laundry', x0: 199, z0: EXTU, x1: SPLIT - EXTU, z1: 60, lights: [[230, 33], [290, 33]], notes: 'Washer and dryer under a folding counter, a utility sink, high windows U2 and U3.' },
  { name: 'Bath 2', x0: 199, z0: 64.5, x1: SPLIT - EXTU, z1: 145.5, lights: [[235, 90], [235, 125], [298, 105]], views: { eye: { pos: [212, 62, 135], target: [310, 40, 80] } },
    notes: 'Walk-in shower along the east wall, double vanity with an LED mirror, toilet; high window U8 onto the patio.' },
  { name: 'Screened patio', x0: SPLIT, z0: EXTU, x1: W - EXTU, z1: D - EXTU, floor: 'tile', materials: ['patioFloor'], lightSpacing: 62,
    views: { eye: { pos: [330, 62, 222], target: [465, 40, 30] } },
    notes: 'Covered by the main roof and enclosed with insect screens above 36″ walls. Porcelain pavers on a waterproof deck; cedar ceiling with LED lights.' },
];
U.fixtures = [
  // bedroom 2
  { id: 'Bed (BR2)', type: 'Queen bed', kind: 'bed', x: 50, z: 38, width: 60, depth: 80, facing: 'north', label: false },
  ...[32, 112].map((x) => ({ id: `Nightstand BR2 ${x}`, type: 'Nightstand', kind: 'nightstand', x, z: 100, width: 16, depth: 18, facing: 'north', label: false })),
  { id: 'Wardrobe (BR2)', type: 'Built-in wardrobe', kind: 'wardrobe', x: EXTU, z: 14, width: 60, depth: 24, facing: 'east', label: false },
  // bedroom 3
  { id: 'Bed (BR3)', type: 'Queen bed', kind: 'bed', x: 50, z: 122.5, width: 60, depth: 80, facing: 'south', label: false },
  ...[32, 112].map((x) => ({ id: `Nightstand BR3 ${x}`, type: 'Nightstand', kind: 'nightstand', x, z: 122.5, width: 16, depth: 18, facing: 'south', label: false })),
  { id: 'Wardrobe (BR3)', type: 'Built-in wardrobe', kind: 'wardrobe', x: EXTU, z: D - EXTU - 24, width: 48, depth: 24, facing: 'north', label: false },
  // laundry, bath 2, hall
  { id: 'Washer & dryer', type: 'Washer and dryer, folding counter over', kind: 'washerDryer', x: 258, z: EXTU, width: 56, depth: 30, facing: 'south', label: 'W/D' },
  { id: 'Laundry sink', type: 'Utility sink cabinet', kind: 'kitchenRun', x: 232, z: EXTU, width: 26, depth: 25.5, facing: 'south', label: false, parts: [{ kind: 'base', width: 26 }] },
  { id: 'Shower (bath 2)', type: 'Walk-in shower', kind: 'shower', x: SPLIT - EXTU - 36, z: 64.5, width: 81, depth: 36, facing: 'west', label: false },
  { id: 'Toilet (bath 2)', type: 'Toilet', kind: 'toilet', x: 199, z: 92, width: 19, depth: 28, facing: 'east', label: false },
  { id: 'Vanity (bath 2)', type: 'Double vanity', kind: 'vanity', x: 218, z: 64.5, width: 60, depth: 22, facing: 'south', mirror: 'led', mirrorWidth: 48, label: false },
  { id: 'Linen cabinet', type: 'Linen cabinet', kind: 'wardrobe', x: 154.5, z: EXTU, width: 38, depth: 18, height: 90, facing: 'south', label: false },
  // patio
  { id: 'Patio table', type: 'Outdoor dining table', kind: 'bistroTable', x: 360, z: 100, width: 60, depth: 36, facing: 'south', chairs: 4, label: false },
  { id: 'Outdoor sofa', type: 'Outdoor sofa', kind: 'sofa', x: 372, z: 186, width: 84, depth: 34, facing: 'north', light: true, label: false },
  { id: 'Lounge chair 420', type: 'Outdoor lounge chair', kind: 'loungeChair', x: 420, z: 30, width: 30, depth: 32, facing: 'south', label: false },
];
U.guards = [
  { id: 'Stair guard (north)', from: [WELL.x0, WELL.z0 - 1], to: [WELL.x1 + 1, WELL.z0 - 1], height: 42, notes: 'Glass guard along the stairwell, 42″ high.' },
  { id: 'Stair guard (east)', from: [WELL.x1 + 1, WELL.z0 - 1], to: [WELL.x1 + 1, WELL.z1], height: 42, notes: 'Glass guard across the east end of the stairwell, 42″ high.' },
];
U.stairLabel = { text: 'DN →', at: [225, 212] };

U.skylights = [[65, 40, 89, 80], [65, 160, 89, 200]]; // a 2′ × 4′ skylight over each upstairs bedroom

export default base;
