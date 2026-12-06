import v1 from './building.js';

// ============================================================================
//  3088 DELPS — VERSION 4. The same block shell, roof, finishes and awnings as version 1
//  (rooms/building.js), with:
//  • the first floor from the owner's fourth sketch: the stair along the north wall at the
//    west end, climbing west; bedroom 1 filling the rest of the west end; bath 1 east of it
//    off a short hall from the foot of the stair (shower, toilet, vanity), with a high
//    window in the shower where side door D3 was; one open kitchen and living space with a
//    U-shaped counter round the east end, from the fridge by door D1 to door D4, and an
//    island;
//  • the second floor rearranged round the new stairwell: a hall from the landing along
//    the stairwell to a glass door out to the screened patio, a laundry north of the hall
//    behind a full-width bifold door system,
//    and bedroom 2, bath 2 and bedroom 3 along the south side.
//  Inches, plan directions, as in building.js.
// ============================================================================

const v4 = structuredClone(v1);
v4.id = 'building-v4';
v4.name = '3088 Delps · Version 4';
v4.versionLabel = 'Version 4';

const W = 480, D = 240.5, EXT = 7.625, P = 4.5, EXTU = 6.5, UP = v1.upper.floor, UH = v1.upper.height;
const SPLIT = 300; // the enclosed rooms upstairs end here, the screened patio starts (as version 1)
// the stair: along the north wall, 3′-6″ wide, bottom riser at x 196 (opening onto the
// living area), climbing west to x 46: 16 risers of 7½″, 15 treads of 10″
const S = { z0: EXT, z1: 49.4, bottom: 196, top: 46 };
const SW = S.z1 + P; // south face of the stair wall
const BR_E = 128; // bedroom 1's east wall (west face)
const BATH_N = 97.2; // bath 1's north wall (south face)
const BATH_E = 196.6; // bath 1's east wall (west face)
// upstairs: the opening over the stair, as far as headroom needs
const WELL = { x0: 44, z0: EXTU, x1: 172, z1: S.z1 };
const HALL_S = 89; // the upstairs hall's south side (north face of the bedroom wall)

// ---------- first floor ----------
v4.walls = v1.walls.filter((w) => w.exterior).map((w) => w.id !== 'South wall' ? w : {
  ...w,
  openings: w.openings.map((o) => o.id !== 'D3' ? o : {
    id: 'S5', type: 'window', at: 134, width: 30, bottom: 56, height: 32, materials: ['windowTbd'],
    notes: 'High window in the bath 1 shower, obscure glass, where side door D3 was (as on the fourth sketch); the rest of the old door opening filled with block.',
  }),
});
v4.walls.push(
  { id: 'Stair wall', inside: 'south', x0: EXT, z0: S.z1, x1: BATH_E, z1: SW, materials: ['drywall'], notes: 'Between the stair and bedroom 1 and the hall.' },
  { id: 'Bedroom 1 east wall', inside: 'west', x0: BR_E, z0: SW, x1: BR_E + P, z1: D - EXT, materials: ['drywall'],
    openings: [
      { id: 'BR1 door', type: 'door', door: 'swing', hinge: 'south', at: 3.5, width: 32, height: 84, notes: 'From the hall at the foot of the stair, swinging into the bedroom, as sketched.' },
    ] },
  { id: 'Bath 1 north wall', inside: 'south', x0: BR_E + P, z0: BATH_N - P, x1: BATH_E + P, z1: BATH_N, materials: ['drywall'],
    openings: [
      { id: 'Bath 1 door', type: 'door', door: 'swing', hinge: 'west', at: 26, width: 30, height: 84, notes: 'From the hall, swinging into the bath, as sketched.' },
    ] },
  { id: 'Bath 1 east wall', inside: 'west', x0: BATH_E, z0: BATH_N, x1: BATH_E + P, z1: D - EXT, materials: ['drywall'] },
);
v4.rooms = [
  { name: 'Bedroom 1', x0: EXT, z0: SW, x1: BR_E, z1: D - EXT, views: { eye: { pos: [115, 62, 222], target: [20, 38, 70] } },
    notes: 'The west end, as on the fourth sketch: windows W1, W2 and S1, a built-in wardrobe; door from the hall at the foot of the stair.' },
  { name: 'Bath 1', x0: BR_E + P, z0: BATH_N, x1: BATH_E, z1: D - EXT, lights: [[165, 120], [165, 170], [165, 214]],
    notes: 'Shower along the south wall with high window S5, toilet and vanity on the west wall; door from the hall. As sketched.' },
  { name: 'Stair', x0: EXT, z0: EXT, x1: BR_E + P, z1: S.z1, menu: false, label: false, lights: [[60, 28], [115, 28]] },
  { name: 'Kitchen & living', x0: BR_E + P, z0: EXT, x1: W - EXT, z1: D - EXT, except: [{ x0: BR_E + P, z0: BATH_N - P, x1: BATH_E + P, z1: D - EXT }],
    labelAt: [300, 200], views: { eye: { pos: [215, 62, 80], target: [455, 40, 190] } },
    notes: 'One open space, as on the fourth sketch: the hall and the foot of the stair at its west end, the living area, and the kitchen at the east end: a U-shaped counter from the refrigerator by door D1 round the storefront to door D4, and an island.' },
];
const ext = v1.fixtures.filter((f) => f.kind === 'box' || f.kind === 'awning'); // meter, outlets, awnings
v4.fixtures = [
  ...ext,
  // kitchen: U-shaped counter round the east end
  { id: 'Refrigerator', type: 'Refrigerator', kind: 'kitchenRun', x: 353.5, z: EXT, width: 36, depth: 30, facing: 'south', label: 'Fridge', parts: [{ kind: 'fridge', width: 36 }] },
  { id: 'Kitchen counter (north)', type: 'Kitchen cabinets', kind: 'kitchenRun', x: 391, z: EXT, width: W - EXT - 391, depth: 25.5, facing: 'south', label: 'Kitchen counter',
    parts: [{ kind: 'drawers', width: 30 }, { kind: 'base', width: 30 }, { kind: 'base', width: W - EXT - 391 - 60 }], uppers: [[0, W - EXT - 391 - 25.5]],
    notes: 'From the refrigerator to the north-east corner, with upper cabinets.' },
  { id: 'Kitchen counter (east)', type: 'Kitchen cabinets', kind: 'kitchenRun', x: W - EXT - 25.5, z: EXT + 25.5, width: D - 2 * EXT - 51, depth: 25.5, facing: 'west', label: false,
    parts: [{ kind: 'drawers', width: 30 }, { kind: 'base', width: D - 2 * EXT - 51 - 148 }, { kind: 'dishwasher', width: 24 }, { kind: 'sink', width: 36 }, { kind: 'base', width: 28 }, { kind: 'drawers', width: 30 }],
    notes: 'Along the storefront, with the sink and dishwasher. The storefront sill is 3′-0″ up, at the counter top.' },
  { id: 'Kitchen counter (south)', type: 'Kitchen cabinets', kind: 'kitchenRun', x: 411.7, z: D - EXT - 25.5, width: W - EXT - 411.7, depth: 25.5, facing: 'north', label: false,
    parts: [{ kind: 'drawers', width: 30 }, { kind: 'base', width: W - EXT - 411.7 - 30 }], notes: 'Along the south wall to door D4, as sketched.' },
  { id: 'Island', type: 'Kitchen island', kind: 'island', x: 343, z: 85, width: 72, depth: 54, facing: 'west', cooktop: true, seats: 3,
    notes: 'Where the sketch shows a square: natural maple, white quartz top with waterfall ends, induction cooktop with a downdraft vent, seats on the west side. ⚠ Size scaled off the sketch.' },
  { id: 'Island pendants', type: 'LED pendant lights', kind: 'pendants', x: 363, z: 89, width: 14, depth: 64, facing: 'east', count: 3, bottom: 72, label: false },
  // living
  { id: 'TV console', type: 'TV and console', kind: 'tvConsole', x: BATH_E + P, z: 128, width: 72, depth: 16, facing: 'east', label: false },
  { id: 'Rug', type: 'Rug', kind: 'rug', x: 214, z: 110, width: 96, depth: 104, label: false },
  { id: 'Sofa', type: 'Sofa', kind: 'sofa', x: 268, z: 122, width: 84, depth: 38, facing: 'west', label: false },
  { id: 'Coffee table', type: 'Coffee table', kind: 'coffeeTable', x: 232, z: 140, width: 26, depth: 48, label: false },
  // bedroom 1
  { id: 'Bed (BR1)', type: 'Queen bed', kind: 'bed', x: 48, z: 112, width: 60, depth: 80, facing: 'west', label: false },
  ...[94, 172].map((z) => ({ id: `Nightstand BR1 ${z}`, type: 'Nightstand', kind: 'nightstand', x: BR_E - 18, z, width: 16, depth: 18, facing: 'west', label: false })),
  { id: 'Wardrobe (BR1)', type: 'Built-in wardrobe', kind: 'wardrobe', x: 84, z: D - EXT - 24, width: 42, depth: 24, facing: 'north', label: false },
  // bath 1, as sketched
  { id: 'Shower (bath 1)', type: 'Shower', kind: 'shower', x: BR_E + P, z: D - EXT - 36, width: BATH_E - BR_E - P, depth: 36, facing: 'north', label: false },
  { id: 'Toilet (bath 1)', type: 'Toilet', kind: 'toilet', x: BR_E + P, z: 166, width: 19, depth: 28, facing: 'east', label: false },
  { id: 'Vanity (bath 1)', type: 'Vanity', kind: 'vanity', x: BR_E + P, z: 120, width: 36, depth: 21, facing: 'east', mirror: 'led', label: false },
];
v4.stairs = [
  { id: 'Stair', along: 'x', z0: S.z0, z1: S.z1, bottom: S.bottom, top: S.top, rise: UP, risers: 16, rail: 'south',
    notes: 'Along the north wall at the west end, as on the fourth sketch: climbs west from the living area to the second floor. Open risers, white oak treads, black steel stringers and handrail, LED strip under each tread.' },
];

// ---------- second floor ----------
const U = v4.upper;
U.floorHoles = [WELL];
const screened = v1.upper.walls.filter((w) => /^Patio (north|south|east) side$/.test(w.id));
U.walls = [
  { id: 'North wall (2nd floor)', exterior: true, inside: 'south', x0: 0, z0: 0, x1: SPLIT, z1: EXTU,
    openings: [
      { id: 'U1', type: 'window', at: 84, width: 48, bottom: 36, height: 60, notes: 'Over the stair.' },
      { id: 'U2', type: 'window', at: 222, width: 36, bottom: 54, height: 30, notes: 'Laundry: high window.' },
    ] },
  { id: 'South wall (2nd floor)', exterior: true, inside: 'north', x0: 0, z0: D - EXTU, x1: SPLIT, z1: D,
    openings: [
      { id: 'U4', type: 'window', at: 35, width: 48, bottom: 24, height: 72, notes: 'Bedroom 2 (egress).' },
      { id: 'U3', type: 'window', at: 136, width: 30, bottom: 60, height: 30, notes: 'Bath 2: high window, obscure glass.' },
      { id: 'U5', type: 'window', at: 215, width: 48, bottom: 24, height: 72, notes: 'Bedroom 3 (egress).' },
    ] },
  { id: 'West wall (2nd floor)', exterior: true, inside: 'east', x0: 0, z0: EXTU, x1: EXTU, z1: D - EXTU,
    openings: [
      { id: 'U6', type: 'window', at: 140 - EXTU, width: 48, bottom: 24, height: 72, notes: 'Bedroom 2.' },
    ] },
  { id: 'Patio wall', exterior: true, inside: 'west', x0: SPLIT - EXTU, z0: EXTU, x1: SPLIT, z1: D - EXTU, notes: 'Between the hall and bedroom 3 and the screened patio.',
    openings: [
      { id: 'U7', type: 'door', door: 'swing', hinge: 'north', swing: 'out', lites: 1, at: 52 - EXTU, width: 36, height: 84,
        notes: 'Single glass door out to the screened patio at the east end of the hall; swings out onto the patio.' },
      { id: 'U8', type: 'window', at: 140 - EXTU, width: 36, bottom: 36, height: 48, notes: 'Bedroom 3: window onto the screened patio.' },
    ] },
  ...screened,
  // inside walls
  { id: 'Stairwell | laundry wall', inside: 'east', x0: WELL.x1, z0: EXTU, x1: WELL.x1 + P, z1: 49.5 },
  // the laundry's front: a bifold door system 9′-0″ wide that folds right back, so the
  // whole laundry opens to the hall (the panels fold out into the hall: the laundry is shallow)
  { id: 'Laundry south wall', inside: 'south', x0: WELL.x1 + P, z0: 45, x1: SPLIT - EXTU, z1: 49.5,
    openings: [
      { id: 'Laundry bifold', type: 'door', door: 'bifold', at: 4.5, width: 108, height: 84, open: 80,
        notes: 'Bifold door system, 9′-0″ wide and 7′-0″ high: four panels on a top track, two folding to each side, so the whole laundry opens to the hall. Shown open.' },
    ] },
  { id: 'Bedrooms north wall (2nd floor)', inside: 'south', x0: EXTU, z0: HALL_S, x1: SPLIT - EXTU, z1: HALL_S + P,
    openings: [
      { id: 'BR2 door', type: 'door', door: 'pocket', hinge: 'west', at: 70 - EXTU, width: 32, height: 84, notes: 'Pocket door from the hall.' },
      { id: 'Bath 2 door', type: 'door', door: 'swing', hinge: 'east', at: 146 - EXTU, width: 28, height: 84, notes: 'From the hall, swinging into the bath.' },
      { id: 'BR3 door', type: 'door', door: 'pocket', hinge: 'east', at: 190 - EXTU, width: 32, height: 84, notes: 'Pocket door from the hall.' },
    ] },
  { id: 'Bedroom 2 | bath 2 wall', inside: 'west', x0: 118, z0: HALL_S + P, x1: 122.5, z1: D - EXTU },
  { id: 'Bath 2 | bedroom 3 wall', inside: 'east', x0: 180, z0: HALL_S + P, x1: 184.5, z1: D - EXTU },
];
const patio = v1.upper.rooms.find((r) => r.name === 'Screened patio');
U.rooms = [
  { name: 'Hall', x0: EXTU, z0: EXTU, x1: SPLIT - EXTU, z1: HALL_S, except: [{ x0: WELL.x0, z0: EXTU, x1: SPLIT - EXTU, z1: 49.5 }], menu: false, labelAt: [100, 70],
    lights: [[25, 28], [25, 70], [90, 70], [160, 70], [230, 70], [280, 70]],
    notes: 'From the stair landing at the west end along the stairwell (glass guard) to the bedrooms, bath 2, the laundry and the glass door out to the screened patio.' },
  { name: 'Laundry', x0: WELL.x1 + P, z0: EXTU, x1: SPLIT - EXTU, z1: 45, lights: [[205, 26], [265, 26]], notes: 'Washer and dryer under a folding counter, a utility sink, a linen cabinet, high window U2; a 9′ bifold door system opens the whole front to the hall.' },
  { name: 'Bedroom 2', x0: EXTU, z0: HALL_S + P, x1: 118, z1: D - EXTU, views: { eye: { pos: [24, 62, 105], target: [110, 40, 200] } },
    notes: 'Vaulted ceiling, windows U4 (south) and U6 (west), built-in wardrobe; pocket door from the hall.' },
  { name: 'Bath 2', x0: 122.5, z0: HALL_S + P, x1: 180, z1: D - EXTU, lights: [[151, 120], [151, 175], [151, 215]], notes: 'Shower along the south wall with high window U3; vanity with an LED mirror and the toilet side by side on the east wall.' },
  { name: 'Bedroom 3', x0: 184.5, z0: HALL_S + P, x1: SPLIT - EXTU, z1: D - EXTU, views: { eye: { pos: [285, 62, 105], target: [190, 40, 200] } },
    notes: 'Vaulted ceiling, egress window U5 (south) and window U8 onto the screened patio, built-in wardrobe; pocket door from the hall.' },
  patio,
];
U.fixtures = [
  // bedroom 2
  { id: 'Bed (BR2)', type: 'Queen bed', kind: 'bed', x: 38, z: 135, width: 60, depth: 80, facing: 'west', label: false },
  ...[117, 195].map((z) => ({ id: `Nightstand BR2 ${z}`, type: 'Nightstand', kind: 'nightstand', x: 100, z, width: 16, depth: 18, facing: 'west', label: false })),
  { id: 'Wardrobe (BR2)', type: 'Built-in wardrobe', kind: 'wardrobe', x: EXTU, z: 94, width: 38, depth: 24, facing: 'east', label: false },
  // bath 2
  { id: 'Shower (bath 2)', type: 'Shower', kind: 'shower', x: 122.5, z: D - EXTU - 40, width: 57.5, depth: 40, facing: 'north', label: false },
  { id: 'Toilet (bath 2)', type: 'Toilet', kind: 'toilet', x: 180 - 28, z: 166, width: 19, depth: 28, facing: 'west', label: false }, // on the east wall, beside the vanity
  { id: 'Vanity (bath 2)', type: 'Vanity', kind: 'vanity', x: 158, z: 125, width: 36, depth: 22, facing: 'west', mirror: 'led', label: false },
  // bedroom 3
  { id: 'Bed (BR3)', type: 'Queen bed', kind: 'bed', x: 184.5, z: 135, width: 60, depth: 80, facing: 'east', label: false },
  ...[117, 195].map((z) => ({ id: `Nightstand BR3 ${z}`, type: 'Nightstand', kind: 'nightstand', x: 184.5, z, width: 16, depth: 18, facing: 'east', label: false })),
  { id: 'Wardrobe (BR3)', type: 'Built-in wardrobe', kind: 'wardrobe', x: SPLIT - EXTU - 24, z: 190, width: 42, depth: 24, facing: 'west', label: false },
  // laundry
  { id: 'Linen cabinet', type: 'Linen cabinet', kind: 'wardrobe', x: WELL.x1 + P + 1, z: EXTU, width: 28, depth: 18, height: 90, facing: 'south', label: false },
  { id: 'Laundry sink', type: 'Utility sink cabinet', kind: 'kitchenRun', x: 207, z: EXTU, width: 26, depth: 25.5, facing: 'south', label: false, parts: [{ kind: 'base', width: 26 }] },
  { id: 'Washer & dryer', type: 'Washer and dryer, folding counter over', kind: 'washerDryer', x: 236, z: EXTU, width: 56, depth: 30, facing: 'south', label: 'W/D' },
  // patio, as version 1
  ...v1.upper.fixtures.filter((f) => /^(Patio table|Outdoor sofa|Lounge chair \d)/.test(f.id)),
];
U.guards = [
  { id: 'Stair guard', from: [WELL.x0 + 2, WELL.z1 + 0.5], to: [WELL.x1, WELL.z1 + 0.5], height: 42, notes: 'Glass guard along the stairwell, 42″ high.' },
];
U.stairLabel = { text: 'DN →', at: [100, 28] };

U.skylights = [[50, 160, 74, 200], [227, 160, 251, 200]]; // a 2′ × 4′ skylight over each upstairs bedroom

export default v4;
