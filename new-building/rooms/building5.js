import v1 from './building.js';
import v3 from './building3.js';

// ============================================================================
//  3088 DELPS — VERSION 5. The same block shell, roof, finishes and awnings as version 1
//  (rooms/building.js), with:
//  • the first floor from the owner's fifth sketch: bath 1 in the south-west corner
//    (corner shower, vanity, toilet), bedroom 1 in the north-west with its door off the
//    entry, a closet between the bedroom and the stair, the stair running north–south in
//    the middle and climbing north from the entry at side door D3, and one open space east
//    of it: the kitchen (fridge and a range against the stair's back wall, a counter
//    along the south wall with the sink, an island), dining by the storefront and a
//    living area;
//  • the second floor rearranged round the new stairwell: bedrooms 2 and 3 at the west
//    end, a hall round the stairwell to bath 2, the laundry and a glass door out to the
//    screened patio. The enclosed rooms reach 27′-0″ from the west end (as version 3), so
//    the patio is 13′-0″.
//  Inches, plan directions, as in building.js.
// ============================================================================

const v5 = structuredClone(v1);
v5.id = 'building-v5';
v5.name = '3088 Delps · Version 5';
v5.versionLabel = 'Version 5';

const W = 480, D = 240.5, EXT = 7.625, P = 4.5, EXTU = 6.5, UP = v1.upper.floor, UH = v1.upper.height;
const SPLIT = 324; // the enclosed rooms upstairs end here, the screened patio starts (as version 3)
// the stair: north–south, 3′-8″ wide between the closet wall and its back wall, bottom
// riser at z 202 (a landing in front of it by the entry), climbing north to z 52:
// 16 risers of 7½″, 15 treads of 10″
const S = { x0: 194.5, x1: 238.8, bottom: 202, top: 52 };
const SB = S.x1 + P; // east face of the stair's back wall (the kitchen side)
const BR_E = 154; // bedroom 1's east wall (west face)
const BR_S = 145; // bedroom 1's south wall (north face)
const BATH_E = 117.9; // bath 1's east wall (west face)
// upstairs: the opening over the stair, as far as headroom needs
const WELL = { x0: S.x0, z0: S.top, x1: S.x1, z1: 176 };

// ---------- first floor ----------
v5.walls = v1.walls.filter((w) => w.exterior).map((w) => w.id !== 'South wall' ? w : {
  ...w, openings: w.openings.map((o) => o.id === 'D3' ? { ...o, hinge: 'west', notes: 'Side door into the entry at the foot of the stair; swings in, hinged on the west jamb, as on the fifth sketch.' } : o),
});
v5.walls.push(
  { id: 'Bedroom 1 south wall', inside: 'north', x0: EXT, z0: BR_S, x1: S.x0, z1: BR_S + P, materials: ['drywall'], notes: 'Between bedroom 1 and the closet (north) and bath 1 and the entry (south).',
    openings: [
      { id: 'BR1 door', type: 'door', door: 'swing', hinge: 'east', at: 123 - EXT, width: 30, height: 84, notes: 'From the entry, swinging into the bedroom, as sketched.' },
    ] },
  { id: 'Bedroom 1 east wall', inside: 'west', x0: BR_E, z0: EXT, x1: BR_E + P, z1: BR_S, materials: ['drywall'],
    openings: [
      { id: 'Closet door', type: 'door', door: 'swing', hinge: 'north', at: 20 - EXT, width: 28, height: 84, notes: 'From the bedroom into its closet.' },
    ] },
  { id: 'Closet | stair wall', inside: 'west', x0: S.x0 - P, z0: EXT, x1: S.x0, z1: BR_S, materials: ['drywall'] },
  { id: 'Bath 1 east wall', inside: 'west', x0: BATH_E, z0: BR_S + P, x1: BATH_E + P, z1: D - EXT, materials: ['drywall'],
    openings: [
      { id: 'Bath 1 door', type: 'door', door: 'swing', hinge: 'south', at: 157 - BR_S - P, width: 30, height: 84, notes: 'From the entry, swinging into the bath, as sketched.' },
    ] },
  { id: 'Stair back wall', inside: 'east', x0: S.x1, z0: 49, x1: SB, z1: D - EXT, materials: ['drywall'], notes: 'Behind the stair: the kitchen range and the refrigerator stand against it.' },
);
v5.rooms = [
  { name: 'Bedroom 1', x0: EXT, z0: EXT, x1: BR_E, z1: BR_S, views: { eye: { pos: [140, 62, 132], target: [20, 38, 50] } },
    notes: 'The north-west corner, as on the fifth sketch: windows N1 and W1; a closet off it; door from the entry.' },
  { name: 'Closet', x0: BR_E + P, z0: EXT, x1: S.x0 - P, z1: BR_S, menu: false, label: false, lights: [[174, 40], [174, 110]],
    notes: 'Walk-in closet off bedroom 1, between it and the stair. ⚠ The sketch shows this space walled in without a door; a door from the bedroom is assumed.' },
  { name: 'Bath 1', x0: EXT, z0: BR_S + P, x1: BATH_E, z1: D - EXT, lights: [[40, 175], [85, 205]],
    notes: 'Corner shower, vanity on the north wall and toilet on the south wall, windows W2 and S1; door from the entry. As sketched.' },
  { name: 'Kitchen, dining & living', x0: BATH_E + P, z0: EXT, x1: W - EXT, z1: D - EXT,
    except: [{ x0: BATH_E + P, z0: EXT, x1: S.x0, z1: BR_S + P }, { x0: S.x0, z0: 49, x1: SB, z1: D - EXT }],
    labelAt: [400, 125], views: { eye: { pos: [460, 62, 60], target: [255, 40, 180] } },
    notes: 'One open space, as on the fifth sketch: the entry at door D3 and the foot of the stair, the kitchen (refrigerator and range against the stair\'s back wall, counter and sink along the south wall, island), dining by the storefront and a living area.' },
];
const ext = v1.fixtures.filter((f) => f.kind === 'box' || f.kind === 'awning'); // meter, outlets, awnings
v5.fixtures = [
  ...ext,
  // kitchen: against the stair's back wall, then along the south wall
  { id: 'Refrigerator', type: 'Refrigerator', kind: 'kitchenRun', x: SB, z: 53, width: 36, depth: 30, facing: 'east', label: 'Fridge', parts: [{ kind: 'fridge', width: 36 }] },
  { id: 'Kitchen counter (range wall)', type: 'Kitchen cabinets', kind: 'kitchenRun', x: SB, z: 89, width: D - EXT - 89, depth: 25.5, facing: 'east', label: 'Range',
    // (listed from the south-west corner northward)
    parts: [{ kind: 'base', width: 25.5 }, { kind: 'drawers', width: 30 }, { kind: 'base', width: D - EXT - 89 - 115.5 }, { kind: 'range', width: 30 }, { kind: 'drawers', width: 30 }],
    notes: 'Against the back of the stair, as sketched: drawers, a 30″ induction range with a hood over it, and base cabinets to the south-west corner.' },
  { id: 'Kitchen counter (south)', type: 'Kitchen cabinets', kind: 'kitchenRun', x: SB + 25.5, z: D - EXT - 25.5, width: 44, depth: 25.5, facing: 'north', label: false,
    parts: [{ kind: 'base', width: 20 }, { kind: 'dishwasher', width: 24 }] },
  { id: 'Kitchen sink', type: 'Kitchen sink cabinet', kind: 'kitchenRun', x: SB + 69.5, z: D - EXT - 25.5, width: 36, depth: 25.5, facing: 'north', label: 'Sink',
    parts: [{ kind: 'sink', width: 36 }], notes: 'Under window S3, as sketched.' },
  { id: 'Island', type: 'Kitchen island', kind: 'island', x: 312, z: 100, width: 60, depth: 48, facing: 'east', seats: 3,
    notes: 'Where the sketch shows a rectangle: natural maple, white quartz top with waterfall ends, seats on the east side. ⚠ Size scaled off the sketch.' },
  { id: 'Island pendants', type: 'LED pendant lights', kind: 'pendants', x: 329, z: 98, width: 14, depth: 64, facing: 'east', count: 3, bottom: 72, label: false },
  // dining, by the storefront
  { id: 'Dining table', type: 'Dining table', kind: 'diningTable', x: 410, z: 140, width: 60, depth: 36, facing: 'east', chairs: 4, label: false },
  { id: 'Dining pendant', type: 'LED pendant light', kind: 'pendants', x: 421, z: 140, width: 14, depth: 60, facing: 'east', count: 1, bottom: 66, linear: true, label: false },
  // living
  { id: 'Sofa', type: 'Sofa', kind: 'sofa', x: 390, z: 76, width: 78, depth: 36, facing: 'north', label: false },
  { id: 'Media console', type: 'Media console and TV', kind: 'tvConsole', x: 390, z: 26, width: 78, depth: 16, facing: 'south', tvAt: 22, label: false },
  // bedroom 1
  { id: 'Bed (BR1)', type: 'Queen bed', kind: 'bed', x: EXT, z: 40, width: 60, depth: 80, facing: 'east', label: false },
  ...[22, 100].map((z) => ({ id: `Nightstand BR1 ${z}`, type: 'Nightstand', kind: 'nightstand', x: EXT, z, width: 18, depth: 18, facing: 'east', label: false })),
  { id: 'Closet (BR1)', type: 'Closet: hanging and drawers', kind: 'wardrobe', x: S.x0 - P - 24, z: 52, width: 90, depth: 24, height: 90, facing: 'west', label: false },
  // bath 1, as sketched
  { id: 'Shower (bath 1)', type: 'Corner shower', kind: 'cornerShower', x: EXT, z: D - EXT, corner: 'south-west', size: 36, label: false },
  { id: 'Vanity (bath 1)', type: 'Vanity', kind: 'vanity', x: 16, z: BR_S + P, width: 48, depth: 22, facing: 'south', mirror: 'led', label: false },
  { id: 'Toilet (bath 1)', type: 'Toilet', kind: 'toilet', x: 86, z: D - EXT - 28, width: 19, depth: 28, facing: 'north', label: false },
];
v5.stairs = [
  { id: 'Stair', x0: S.x0, x1: S.x1, bottom: S.bottom, top: S.top, rise: UP, risers: 16, rail: 'east',
    notes: 'Runs north–south in the middle of the house, as on the fifth sketch: from a landing by the entry at door D3 it climbs north to the second floor. Open risers, white oak treads, black steel stringers and handrail, LED strip under each tread.' },
];

// ---------- second floor ----------
const U = v5.upper;
U.floorHoles = [WELL];
U.roofCeilings = structuredClone(v3.upper.roofCeilings);
const screened = structuredClone(v3.upper.walls.filter((w) => /^Patio (north|south|east) side$/.test(w.id)));
const HX = 154; // the hall's west side (east face of the bedrooms' wall)
U.walls = [
  { id: 'North wall (2nd floor)', exterior: true, inside: 'south', x0: 0, z0: 0, x1: SPLIT, z1: EXTU,
    openings: [
      { id: 'U1', type: 'window', at: 40, width: 60, bottom: 24, height: 72, notes: 'Bedroom 2: tall window (egress).' },
      { id: 'U2', type: 'window', at: 200, width: 30, bottom: 36, height: 60, notes: 'At the top of the stair.' },
      { id: 'U3', type: 'window', at: 270, width: 30, bottom: 60, height: 30, notes: 'Bath 2: high window, obscure glass.' },
    ] },
  { id: 'South wall (2nd floor)', exterior: true, inside: 'north', x0: 0, z0: D - EXTU, x1: SPLIT, z1: D,
    openings: [
      { id: 'U4', type: 'window', at: 50, width: 48, bottom: 24, height: 72, notes: 'Bedroom 3 (egress).' },
      { id: 'U5', type: 'window', at: 270, width: 30, bottom: 54, height: 30, notes: 'Laundry: high window.' },
    ] },
  { id: 'West wall (2nd floor)', exterior: true, inside: 'east', x0: 0, z0: EXTU, x1: EXTU, z1: D - EXTU,
    openings: [
      { id: 'U6', type: 'window', at: 40 - EXTU, width: 48, bottom: 54, height: 30, notes: 'Bedroom 2: high window over the bed.' },
      { id: 'U7w', type: 'window', at: 154 - EXTU, width: 48, bottom: 54, height: 30, notes: 'Bedroom 3: high window over the bed.' },
    ] },
  { id: 'Patio wall', exterior: true, inside: 'west', x0: SPLIT - EXTU, z0: EXTU, x1: SPLIT, z1: D - EXTU, notes: 'Between the hall, bath 2 and the laundry and the screened patio.',
    openings: [
      { id: 'U7', type: 'door', door: 'swing', hinge: 'north', swing: 'out', lites: 1, at: 12 - EXTU, width: 36, height: 84,
        notes: 'Single glass door out to the screened patio at the east end of the hall; swings out onto the patio.' },
    ] },
  ...screened,
  // inside walls
  { id: 'Bedrooms | hall wall', inside: 'west', x0: HX - P, z0: EXTU, x1: HX, z1: D - EXTU,
    openings: [
      { id: 'BR2 door', type: 'door', door: 'swing', hinge: 'south', at: 84 - EXTU, width: 32, height: 84, notes: 'From the hall.' },
      { id: 'BR3 door', type: 'door', door: 'swing', hinge: 'north', at: 128 - EXTU, width: 32, height: 84, notes: 'From the hall.' },
    ] },
  { id: 'Bedroom 2 | bedroom 3 wall', inside: 'north', x0: EXTU, z0: 118, x1: HX - P, z1: 122.5 },
  { id: 'Stair back wall (2nd floor)', inside: 'east', x0: S.x1, z0: S.top, x1: SB, z1: D - EXTU,
    openings: [
      { id: 'Laundry door', type: 'door', door: 'swing', hinge: 'north', at: 186 - S.top, width: 30, height: 84, notes: 'From the hall south of the stairwell.' },
    ] },
  { id: 'Bath 2 north wall', inside: 'south', x0: SB, z0: S.top, x1: SPLIT - EXTU, z1: S.top + P,
    openings: [
      { id: 'Bath 2 door', type: 'door', door: 'swing', hinge: 'west', at: 252 - SB, width: 28, height: 84, notes: 'From the hall at the top of the stair.' },
    ] },
  { id: 'Bath 2 | laundry wall', inside: 'north', x0: SB, z0: 150, x1: SPLIT - EXTU, z1: 154.5 },
];
const patio = structuredClone(v3.upper.rooms.find((r) => r.name === 'Screened patio'));
U.rooms = [
  { name: 'Bedroom 2', x0: EXTU, z0: EXTU, x1: HX - P, z1: 118, views: { eye: { pos: [140, 62, 110], target: [20, 45, 50] } },
    notes: 'Vaulted ceiling, tall north window U1 and a high west window over the bed, built-in wardrobe.' },
  { name: 'Bedroom 3', x0: EXTU, z0: 122.5, x1: HX - P, z1: D - EXTU, views: { eye: { pos: [140, 62, 130], target: [20, 45, 190] } },
    notes: 'Vaulted ceiling, egress window U4 (south) and a high west window over the bed, built-in wardrobe.' },
  { name: 'Hall', x0: HX, z0: EXTU, x1: SPLIT - EXTU, z1: D - EXTU, menu: false, labelAt: [174, 140],
    except: [{ x0: WELL.x0, z0: WELL.z0, x1: WELL.x1, z1: WELL.z1 }, { x0: S.x1, z0: S.top, x1: SPLIT - EXTU, z1: D - EXTU }],
    lights: [[174, 30], [174, 90], [174, 150], [174, 212], [216, 205], [216, 28], [280, 28]],
    notes: 'Round the stairwell (glass guards): the bedrooms off its west side, bath 2 and the glass door to the screened patio off its north end, the laundry off its south end.' },
  { name: 'Bath 2', x0: SB, z0: S.top + P, x1: SPLIT - EXTU, z1: 150, lights: [[265, 80], [295, 120]], notes: 'Shower, toilet, vanity with an LED mirror; high window U3.' },
  { name: 'Laundry', x0: SB, z0: 154.5, x1: SPLIT - EXTU, z1: D - EXTU, lights: [[280, 195]], notes: 'Washer and dryer under a folding counter, high window U5.' },
  patio,
];
U.fixtures = [
  // bedroom 2
  { id: 'Bed (BR2)', type: 'Queen bed', kind: 'bed', x: EXTU, z: 32, width: 60, depth: 80, facing: 'east', label: false },
  ...[14, 92].map((z) => ({ id: `Nightstand BR2 ${z}`, type: 'Nightstand', kind: 'nightstand', x: EXTU, z, width: 18, depth: 18, facing: 'east', label: false })),
  { id: 'Wardrobe (BR2)', type: 'Built-in wardrobe', kind: 'wardrobe', x: HX - P - 24, z: 12, width: 60, depth: 24, facing: 'west', label: false },
  // bedroom 3
  { id: 'Bed (BR3)', type: 'Queen bed', kind: 'bed', x: EXTU, z: 148, width: 60, depth: 80, facing: 'east', label: false },
  ...[130, 208].map((z) => ({ id: `Nightstand BR3 ${z}`, type: 'Nightstand', kind: 'nightstand', x: EXTU, z, width: 18, depth: 18, facing: 'east', label: false })),
  { id: 'Wardrobe (BR3)', type: 'Built-in wardrobe', kind: 'wardrobe', x: HX - P - 24, z: 178, width: 54, depth: 24, facing: 'west', label: false },
  // bath 2
  { id: 'Shower (bath 2)', type: 'Shower', kind: 'shower', x: SPLIT - EXTU - 36, z: S.top + P, width: 60, depth: 36, facing: 'west', label: false },
  { id: 'Toilet (bath 2)', type: 'Toilet', kind: 'toilet', x: SB, z: 95, width: 19, depth: 28, facing: 'east', label: false },
  { id: 'Vanity (bath 2)', type: 'Vanity', kind: 'vanity', x: 252, z: 128, width: 40, depth: 22, facing: 'north', mirror: 'led', label: false },
  // laundry
  { id: 'Washer & dryer', type: 'Washer and dryer, folding counter over', kind: 'washerDryer', x: SPLIT - EXTU - 30, z: 165, width: 56, depth: 30, facing: 'west', label: 'W/D' },
  // patio, as version 3
  ...structuredClone(v3.upper.fixtures.filter((f) => /^(Patio table|Outdoor sofa|Lounge chair \d)/.test(f.id))),
];
U.guards = [
  { id: 'Stair guard (west)', from: [WELL.x0 - 0.5, WELL.z0], to: [WELL.x0 - 0.5, WELL.z1 + 1], height: 42, notes: 'Glass guard along the stairwell, 42″ high.' },
  { id: 'Stair guard (south)', from: [WELL.x0 - 0.5, WELL.z1 + 0.5], to: [WELL.x1, WELL.z1 + 0.5], height: 42, notes: 'Glass guard across the south end of the stairwell, 42″ high.' },
];
U.stairLabel = { text: 'DN ↓', at: [216, 80] };

export default v5;
