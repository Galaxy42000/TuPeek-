import v1 from './building.js';

// ============================================================================
//  3088 DELPS — VERSION 2. The same house as version 1 (rooms/building.js), except
//  upstairs: bedrooms 2 and 3 become one primary bedroom with its own bath and a
//  walk-in closet. Everything else (the first floor, the stair, hall, bath 2, laundry,
//  sitting nook and screened patio) is copied from version 1, so changes there carry
//  over. Inches, plan directions, as in building.js.
// ============================================================================

const v2 = structuredClone(v1);
v2.id = 'building-v2';
v2.name = '3088 Delps · Version 2';
v2.versionLabel = 'Version 2';

const U = v2.upper;
const EXTU = 6.5, P = 4.5;
const X1 = 148; // east side of the suite: the stair wall (its west face)
const ZS = 140; // the bedroom's south wall: the bath and closet are south of it
const XB = 76; // the wall between the bath (west) and the closet (east)

// ---- walls: one bedroom instead of two, then the bath and closet south of it ----
const byId = (id) => U.walls.find((w) => w.id === id);
// the stair wall keeps only the door from the landing into the bedroom
byId('Bedrooms east wall (2nd floor)').openings = byId('Bedrooms east wall (2nd floor)').openings.filter((o) => o.id === 'BR2 door');
byId('Bedrooms east wall (2nd floor)').openings[0].id = 'Bedroom door';
// south windows: a high window in the closet; west: a high, obscure window in the bath
byId('South wall (2nd floor)').openings = byId('South wall (2nd floor)').openings.map((o) =>
  o.id === 'U4' ? { ...o, at: 96, width: 30, bottom: 54, height: 30, notes: 'Walk-in closet: high window.' } : o);
byId('West wall (2nd floor)').openings = [
  { id: 'U6', type: 'window', at: 152 - EXTU, width: 36, bottom: 60, height: 30, notes: 'Primary bath: high window, obscure glass.' },
];
U.walls = U.walls.filter((w) => w.id !== 'Bedroom wall (2nd floor)');
U.walls.push(
  { id: 'Bedroom | bath and closet wall', inside: 'north', x0: EXTU, z0: ZS, x1: X1, z1: ZS + P,
    openings: [
      { id: 'Bath door', type: 'door', door: 'pocket', hinge: 'west', at: 30, width: 30, height: 84, notes: 'Pocket door from the bedroom into the primary bath.' },
      { id: 'Closet door', type: 'door', door: 'swing', hinge: 'east', at: 97.5, width: 28, height: 84, notes: 'From the bedroom into the walk-in closet.' },
    ] },
  { id: 'Bath | closet wall', inside: 'west', x0: XB, z0: ZS + P, x1: XB + P, z1: 240.5 - EXTU },
);

U.skylights = [[40, 40, 64, 80], [88, 40, 112, 80]]; // two 2′ × 4′ skylights over the primary bedroom

// ---- rooms ----
U.rooms = [
  { name: 'Primary bedroom', x0: EXTU, z0: EXTU, x1: X1, z1: ZS, views: { eye: { pos: [100, 62, 128], target: [10, 42, 50] } },
    notes: 'Bedrooms 2 and 3 of version 1 made into one room: vaulted ceiling, tall north window U1, king bed; its own bath and walk-in closet to the south.' },
  { name: 'Primary bath', x0: EXTU, z0: ZS + P, x1: XB, z1: 240.5 - EXTU, views: { eye: { pos: [70, 62, 150], target: [10, 40, 225] } },
    notes: 'Attached to the primary bedroom (pocket door): corner shower, toilet, vanity with an LED mirror, high window U6.' },
  { name: 'Walk-in closet', x0: XB + P, z0: ZS + P, x1: X1, z1: 240.5 - EXTU, views: { eye: { pos: [112, 62, 150], target: [112, 40, 230] } },
    notes: 'Hanging space along the east side, shelves along the west, high window U4.' },
  ...U.rooms.filter((r) => !['Bedroom 2', 'Bedroom 3'].includes(r.name)),
];

// ---- furniture: the suite's own, the rest as in version 1 ----
U.fixtures = [
  { id: 'Bed (primary)', type: 'King bed', kind: 'bed', x: EXTU, z: 30, width: 76, depth: 80, facing: 'east', label: false },
  ...[10, 108].map((z) => ({ id: `Nightstand ${z}`, type: 'Nightstand', kind: 'nightstand', x: EXTU, z, width: 18, depth: 18, facing: 'east', label: false })),
  { id: 'Dresser', type: 'Dresser', kind: 'tvConsole', x: X1 - 18, z: 40, width: 60, depth: 18, facing: 'west', tv: false, label: false },
  // bath
  { id: 'Shower (primary bath)', type: 'Corner shower', kind: 'cornerShower', x: EXTU, z: 240.5 - EXTU, corner: 'south-west', size: 38, label: false },
  { id: 'Toilet (primary bath)', type: 'Toilet', kind: 'toilet', x: EXTU, z: 150, width: 19, depth: 28, facing: 'east', label: false },
  { id: 'Vanity (primary bath)', type: 'Vanity', kind: 'vanity', x: XB - 22, z: 186, width: 40, depth: 22, facing: 'west', mirror: 'led', label: false },
  // walk-in closet
  { id: 'Closet hanging', type: 'Closet: hanging and drawers', kind: 'wardrobe', x: X1 - 24, z: 150, width: 80, depth: 24, height: 90, facing: 'west', label: false },
  { id: 'Closet shelves', type: 'Closet shelves', kind: 'wardrobe', x: XB + P, z: 162, width: 68, depth: 14, height: 84, facing: 'east', label: false },
  ...U.fixtures.filter((f) => !/BR2|BR3/.test(f.id)),
];

export default v2;
