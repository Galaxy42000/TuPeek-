import v3 from './building3.js';

// ============================================================================
//  3088 DELPS — VERSION 6. Version 3 (rooms/building3.js) with its stair reversed:
//  • first floor as version 3, but the stair along the south wall now starts beside
//    side door D3 (the door by bath 1) and climbs east, arriving upstairs at the east end;
//  • second floor: the stairwell moves east with it, and the top of the stair needs a
//    landing where version 3's patio began, so the enclosed rooms reach 33′-0″ from the
//    west end along the south side and the screened patio becomes an L round that
//    landing (13′-0″ deep on the north side, 7′-0″ on the south). The glass door to the
//    patio opens off the landing. Bedrooms 2 and 3, bath 2 and the laundry are as in
//    version 3; the hall runs along the north side of the stairwell to the landing.
//  Inches, plan directions, as in building.js.
// ============================================================================

const v6 = structuredClone(v3);
v6.id = 'building-v6';
v6.name = '3088 Delps · Version 6';
v6.versionLabel = 'Version 6';

const W = 480, D = 240.5, EXTU = 6.5, UH = v3.upper.height;
const SPLIT = 324; // the patio's west side, north of the landing (as version 3)
const LX = 396; // east side of the enclosed landing, south of the patio
const PZ = 150; // the patio's south side next to the landing
// the stair, reversed: bottom riser at x 198 by door D3, climbing east to x 348
const S = { bottom: 198, top: 348 };
// upstairs: the opening over the stair, as far as headroom needs
const WELL = { x0: 228, z0: 190, x1: S.top, z1: D - EXTU };

// ---------- first floor: as version 3, the stair reversed ----------
v6.stairs = [{
  ...v6.stairs[0], bottom: S.bottom, top: S.top,
  notes: 'Along the south wall, reversed from version 3: starts beside side door D3, by bath 1, and climbs east to the second floor. Open risers, white oak treads, black steel stringers and handrail, LED strip under each tread.',
}];
const kdl = v6.rooms.find((r) => r.name === 'Kitchen, dining & living');
kdl.notes = kdl.notes.replace('the stair along the south wall,', 'the stair along the south wall (starting by door D3 and climbing east),');

// ---------- second floor ----------
const U = v6.upper;
U.floorHoles = [WELL];
U.roofCeilings = [
  { x0: 0, z0: 0, x1: SPLIT, z1: D, id: 'Vaulted ceiling', materials: ['drywallCeiling'] },
  { x0: SPLIT, z0: PZ, x1: LX, z1: D, id: 'Vaulted ceiling (landing)', materials: ['drywallCeiling'] },
  { x0: SPLIT, z0: 0, x1: W, z1: PZ, id: 'Patio ceiling', type: 'Porch ceiling', material: 'wood', materials: ['porchCeiling'], notes: 'Tongue-and-groove cedar boards following the roof.' },
  { x0: LX, z0: PZ, x1: W, z1: D, id: 'Patio ceiling (south)', type: 'Porch ceiling', material: 'wood', materials: ['porchCeiling'], notes: 'Tongue-and-groove cedar boards following the roof.' },
];
const screen = (w) => {
  const L = w.inside === 'west' ? w.z1 - w.z0 : w.x1 - w.x0, post = 5.5, n = L > 200 ? 4 : L > 120 ? 3 : 2, bay = (L - (n + 1) * post) / n;
  return { ...w, exterior: true, bothOut: true, materials: ['porchWall'], notes: 'Screened: a 36″ wall (the guard) with insect screen above it, between posts, up to the roof beam.',
    openings: Array.from({ length: n }, (_, i) => ({ id: `${w.id} screen ${i + 1}`, type: 'screen', at: post + i * (bay + post), width: bay, bottom: 36, height: UH - 36 - 6, materials: ['screen'] })) };
};
const keep = (id) => U.walls.find((w) => w.id === id);
U.walls = [
  keep('North wall (2nd floor)'),
  // the south wall now runs on past the stair to the landing's east side
  { ...keep('South wall (2nd floor)'), x1: LX,
    openings: [...keep('South wall (2nd floor)').openings.filter((o) => o.id !== 'U5'),
      { id: 'U5', type: 'window', at: 140, width: 36, bottom: 36, height: 60, notes: 'Over the foot of the stair.' },
      { id: 'U9', type: 'window', at: 352, width: 36, bottom: 36, height: 60, notes: 'On the landing at the top of the stair.' }] },
  keep('West wall (2nd floor)'),
  // walls between the house and the L-shaped patio
  { id: 'Patio wall', exterior: true, inside: 'west', x0: SPLIT - EXTU, z0: EXTU, x1: SPLIT, z1: PZ,
    notes: 'Between bath 2 and the laundry and the screened patio.',
    openings: keep('Patio wall').openings.filter((o) => o.type === 'window') },
  { id: 'Patio wall (landing)', exterior: true, inside: 'south', x0: SPLIT - EXTU, z0: PZ, x1: LX, z1: PZ + EXTU,
    notes: 'Between the hall and landing and the screened patio.',
    openings: [
      { id: 'U7', type: 'door', door: 'swing', hinge: 'east', swing: 'out', lites: 1, at: 344 - (SPLIT - EXTU), width: 36, height: 84,
        notes: 'Single glass door out to the screened patio from the landing at the top of the stair; swings out onto the patio.' },
    ] },
  { id: 'Landing east wall', exterior: true, inside: 'west', x0: LX - EXTU, z0: PZ + EXTU, x1: LX, z1: D - EXTU,
    openings: [{ id: 'U10', type: 'window', at: 30, width: 36, bottom: 36, height: 48, notes: 'Landing: window onto the screened patio.' }] },
  // the screened sides of the patio
  screen({ id: 'Patio north side', inside: 'south', x0: SPLIT, z0: 0, x1: W, z1: EXTU }),
  screen({ id: 'Patio east side', inside: 'west', x0: W - EXTU, z0: EXTU, x1: W, z1: D - EXTU }),
  screen({ id: 'Patio south side', inside: 'north', x0: LX, z0: D - EXTU, x1: W, z1: D }),
  // inside walls as version 3
  ...U.walls.filter((w) => !w.exterior),
];
U.rooms = [
  ...U.rooms.filter((r) => ['Bedroom 2', 'Bedroom 3', 'Laundry', 'Bath 2'].includes(r.name)),
  { name: 'Hall', x0: 152.5, z0: EXTU, x1: LX - EXTU, z1: D - EXTU, menu: false, labelAt: [173, 100],
    except: [{ x0: 194.5, z0: EXTU, x1: LX, z1: 150 }, { x0: SPLIT - EXTU, z0: PZ, x1: LX, z1: PZ + EXTU }, WELL],
    lights: [[173, 30], [173, 90], [173, 150], [173, 212], [210, 172], [270, 172], [330, 172], [370, 200]],
    notes: 'From the bedrooms along the north side of the stairwell (glass guard) to the landing at the top of the stair, with the glass door out to the screened patio.' },
  { name: 'Screened patio', x0: SPLIT, z0: EXTU, x1: W - EXTU, z1: D - EXTU, floor: 'tile', materials: ['patioFloor'], lightSpacing: 62,
    except: [{ x0: SPLIT - EXTU, z0: PZ, x1: LX, z1: D }], labelAt: [400, 80],
    views: { eye: { pos: [335, 62, 20], target: [460, 40, 200] } },
    notes: 'An L round the landing at the top of the stair: covered by the main roof and enclosed with insect screens above 36″ walls. Porcelain pavers on a waterproof deck; cedar ceiling with LED lights.' },
];
U.fixtures = [
  ...U.fixtures.filter((f) => !/^(Patio table|Outdoor sofa|Lounge chair \d)/.test(f.id)),
  { id: 'Patio table', type: 'Outdoor dining table', kind: 'bistroTable', x: 395, z: 40, width: 60, depth: 36, facing: 'south', chairs: 4, label: false },
  { id: 'Outdoor sofa', type: 'Outdoor sofa', kind: 'sofa', x: 402, z: 194, width: 66, depth: 34, facing: 'north', light: true, label: false },
  { id: 'Lounge chair 430', type: 'Outdoor lounge chair', kind: 'loungeChair', x: 340, z: 20, width: 30, depth: 32, facing: 'south', label: false },
];
U.guards = [
  { id: 'Stair guard (north)', from: [WELL.x0, WELL.z0 - 0.5], to: [WELL.x1, WELL.z0 - 0.5], height: 42, notes: 'Glass guard along the stairwell, 42″ high.' },
  { id: 'Stair guard (west)', from: [WELL.x0 - 0.5, WELL.z0 - 0.5], to: [WELL.x0 - 0.5, WELL.z1], height: 42, notes: 'Glass guard across the west end of the stairwell, 42″ high.' },
];
U.stairLabel = { text: 'DN ←', at: [330, 212] };

export default v6;
