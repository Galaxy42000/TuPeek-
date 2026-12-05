// ============================================================================
//  3088 DELPS — every number in this file is in INCHES.
//  Source: the hand-drawn floor plan "3088 DELPS", scale ¼″ = 1′-0″: a single open
//  room, 40′-0″ × 20′-0½″ outside, with concrete block (CMU) outside walls.
//
//  Anything marked ⚠ is not written on the plan: it was scaled off the drawing or
//  assumed, and should be measured. The plan gives positions and widths only, so
//  every height (walls, doors, windows), the roof and the finishes are assumed.
//
//  How positions work
//  ------------------
//  • Directions in this file are PLAN directions: north is the top of the plan.
//    x = inches east of the building's west outside face,
//    z = inches south of its north outside face.
//  • rooms/site.js says which way the top of the plan really faces. The viewer shows
//    true directions, so IDs and notes should be written in true directions.
//  • `surfaces` and `materials` record what things are made of (shown when you click
//    them); see rooms/materials.js.
//  • Walls are boxes: x0–x1 by z0–z1. `inside` names the side the room is on.
//  • A door's or window's `at` is its distance from the wall's north end (walls
//    running north–south) or west end (walls running east–west). The plan's
//    dimensions are measured from the OUTSIDE corners, so on the west and east walls
//    (which start inside the north wall) `at` is the plan figure minus EXT.
//
//  Everything else the viewer can build (beams, vaults, sloped ceilings, decks,
//  plumbing, wiring, fixtures, surroundings) is optional; see README.md for the list
//  and ../rooms/house.js (the TuPeek house) for worked examples of each.
// ============================================================================

const W = 480; // 40′-0″ east–west, outside faces (both long sides of the plan)
const D = 240.5; // 20′-0½″ north–south, outside faces (west side of the plan)
const EXT = 7.625; // 8″ concrete block: 7⅝″ actual
const C = 8; // one course of block
const H = 16 * C; // ⚠ 10′-8″ walls (16 courses), floor to ceiling: not on the plan
const HEAD = 11 * C; // ⚠ 7′-4″ to the top of every door and window opening (11 courses)
const PITCH = 4 / 12; // ⚠ roof pitch, assumed
const FP0 = 392.5, FP1 = 464.5; // the existing fireplace: 6′-0″ of the north side, 392½″ to 464½″ from the west corner
const RIDGE = H + 6 + PITCH * (D / 2); // roof ridge height (see `roof`)

// windows: ⚠ 4′-0″ tall on a 3′-4″ sill (5 courses up), heads at HEAD
const win = (id, at, width, notes) => ({ id, type: 'window', at, width, bottom: HEAD - 48, height: 48, materials: ['windowTbd'], notes });
// doors: 3′-0″ × 7′-0″ hollow metal, ⚠ height assumed
const door = (id, at, hinge, notes) => ({ id, type: 'door', door: 'swing', hinge, at, width: 36, height: 84, notes });

const building = {
  id: 'building',
  kind: 'house', // built by js/houseBuilder.js
  name: '3088 Delps',
  height: H,
  front: 'south', // ⚠ assumed: the side with two doors and the water service (the Front and Side views look at it)
  construction: 'cmu', // outside walls are concrete block (see blockFraming in js/framingBuilder.js)

  // ground level outside, relative to the floor slab
  grade: -4, // ⚠ assumed: slab 4″ above the ground

  // colours the viewer draws with (textures are generated from these)
  palette: {
    walls: '#ebe9e3', // painted block inside
    cmu: '#a3a19b', // bare grey block outside
    mortar: '#b9b6ae',
    ceiling: '#f6f5f1',
    trim: '#f8f7f3',
    doors: '#6f757b', // painted hollow metal
    frames: '#3a3631', // dark bronze door and window frames
    floor: '#a3a29c', // concrete slab
    floorType: 'concrete',
    ground: '#d3d8cf',
    shingles: '#45474b',
    fascia: '#f4f2ea',
    soffit: '#f2f0e8',
    // (unused here, kept for fixtures the viewer can add)
    tileFloor: '#a7a8a6', cabinets: '#f1efe9', island: '#f1efe9', counter: '#e9e7e2', backsplash: '#f3f3f1',
    grout: '#d2cfc7', hardware: '#2a2a2a', stoolSeat: '#cfc9bf', stoolLegs: '#8a8a8a', pendant: '#8a8a8a',
  },
  style: {
    baseboard: false,
  },

  // Default materials by kind of surface (keys from rooms/materials.js).
  surfaces: {
    floor: ['concreteSlab'],
    masonry: ['cmuWall'],
    walls: ['cmuWall'],
    ceiling: ['ceilingTbd'],
    windows: ['windowTbd'],
    doors: ['hmDoor'],
    roof: ['roofTbd'],
  },

  // Floor/ceiling outline: one or more [x0, z0, x1, z1] rectangles (outside faces).
  footprint: [
    [0, 0, W, D],
  ],

  // type: 'window' | 'door' | 'opening'
  // door: 'swing' | 'pair' | 'pocket' | 'bypass' | 'slider' | 'bifold';  hinge = which jamb the hinges are on (plan direction)
  walls: [
    // North side, west → east on the plan: 47⅝″, window 32″ (to 80¼″), 10′-6″, window 32″
    // (208″ to 240½″), 6′-0″, door 36″ (from 312½″), 44″, the existing fireplace 6′-0″
    // wide (see `fireplaces`), 16″ to the corner.
    { id: 'North wall', exterior: true, inside: 'south', x0: 0, z0: 0, x1: FP0, z1: EXT,
      notes: 'Concrete block, under the north eave of the roof. The existing fireplace takes the next 6′-0″ of the north side.',
      openings: [
        win('N1', 47.625, 32, 'From 47⅝″ to about 80″ from the west corner (the plan marks 80¼″ at its east side).'),
        win('N2', 208, 32, 'From 208″ to about 240″ from the west corner (the plan marks 240½″ at its east side).'),
        door('D1', 312.5, 'west', 'Starts 312½″ from the west corner. Swings in, hinged on the west jamb, as drawn.'),
      ] },
    { id: 'North wall (east end)', exterior: true, inside: 'south', x0: FP1, z0: 0, x1: W, z1: EXT,
      notes: 'Concrete block, the 16″ between the fireplace and the north-east corner.' },
    // South side, west → east: 47½″, window 32″, wall, door 36″, wall, window 2′-0″, wall,
    // window 32″, 20″, door 36″, 20″, window 32″, 24″ to the corner (from the east end:
    // 24″, 56″, 76″, 115¾″, 135¾″). A seam in the concrete 24′ from the west end.
    { id: 'South wall', exterior: true, inside: 'north', x0: 0, z0: D - EXT, x1: W, z1: D,
      notes: 'Concrete block. Water service (H₂O) comes in near the middle, at the seam in the slab.',
      openings: [
        win('S1', 47.5, 32, 'Starts 47½″ from the west corner.'),
        door('D3', 127.25, 'east', 'Swings in, hinged on the east jamb, as drawn. ⚠ Position scaled off the plan (no figure for the walls either side).'),
        win('S2', 217, 24, '2′-0″ wide. ⚠ Position scaled off the plan.'),
        win('S3', 312.25, 32, 'From 167¾″ to 135¾″ from the east corner, as dimensioned.'),
        door('D4', 366.125, 'west', 'Swings in, hinged on the west jamb, as drawn. The plan marks its opening from 76″ to 115¾″ from the east corner (39¾″, likely the masonry opening for a 3′-0″ door and frame); the 36″ door is centred in it.'),
        win('S4', 424, 32, 'From 56″ to 24″ from the east corner.'),
      ] },
    // West side, north → south: 4′-8½″, window 32″ (56″ to 88½″), 5′-3″, window 32″
    // (152½″ to 185″), 4′-6″. The electric meter is on the outside near the south end.
    { id: 'West wall', exterior: true, inside: 'east', x0: 0, z0: EXT, x1: EXT, z1: D - EXT,
      notes: 'Concrete block, the gable end at the west. The electric meter is on its outside face.',
      openings: [
        win('W1', 56.5 - EXT, 32, '4′-8½″ from the north corner (56½″ to 88½″).'),
        win('W2', 152.5 - EXT, 32, '152½″ to 184½″ from the north corner (the plan marks 185″).'),
      ] },
    // East side: 23¾″ of block at each corner and a glass storefront between, with three
    // mullions (four equal lights).
    { id: 'East wall', exterior: true, inside: 'west', x0: W - EXT, z0: EXT, x1: W, z1: D - EXT,
      notes: 'Concrete block piers 23¾″ wide at each corner, glass storefront between. The plan writes 19′-9½″ along this side, 3″ less than the 20′-0½″ on the west side. ⚠ Modeled square at 20′-0½″.',
      openings: [
        { id: 'SF', type: 'window', kind: 'Storefront window', at: 23.75 - EXT, width: D - 2 * 23.75, bottom: 2 * C, height: HEAD - 2 * C, grid: [4, 1], materials: ['storefront'],
          notes: 'Four equal lights between three mullions, as drawn. ⚠ Height assumed: 16″ (two courses) of block below, head at 7′-4″.' },
      ] },
  ],

  // Rooms: inside faces of their walls. The building is one open room.
  rooms: [
    { name: 'Main room', x0: EXT, z0: EXT, x1: W - EXT, z1: D - EXT, notes: 'One open room; the plan shows no inside walls.' },
  ],

  // Roof (see js/roofBuilder.js). ⚠ Not on the plan: assumed a simple gable roof with its
  // ridge east–west, eaves over the long north and south walls.
  roof: {
    x0: 0, z0: 0, x1: W, z1: D,
    ridge: 'x',
    plate: H + 6, // roof surface over the outside face of the eave walls (wood plate on the top course)
    pitch: PITCH,
    overhang: 12, rake: 8, fascia: 6, // ⚠ assumed
    notes: `⚠ Not on the plan: assumed a gable roof, ${PITCH * 12}-in-12 pitch, ridge running east–west down the middle, wood rafters on the block walls.`,
  },

  // Control joint ("SEEM IN CONC" on the plan): 24′ from the west end, 16′ from the east.
  slabJoints: [
    { id: 'Seam in concrete', from: [288, EXT], to: [288, D - EXT], notes: 'Seam (joint) in the concrete slab, 24′-0″ from the west end and 16′-0″ from the east end, as written on the plan.' },
  ],

  // The existing fireplace: the 6′-0″ outlined on the north side, standing about 24″ out
  // past the wall (scaled) with its face flush with the inside of the wall.
  fireplaces: [
    { id: 'Fireplace', type: 'Fireplace (existing)', x0: FP0, x1: FP1, z0: -24, z1: EXT, height: H,
      firebox: { width: 36, height: 29, depth: 18, bottom: 0 },
      hearth: { width: 60, depth: 20, thickness: 1 },
      chimney: { x0: (FP0 + FP1) / 2 - 16, x1: (FP0 + FP1) / 2 + 16, z0: -24, z1: -4, top: Math.ceil(RIDGE + 24) },
      masonry: 'riverStone', materials: ['fireplace'],
      notes: 'Existing fireplace of large natural river stone, 6′-0″ wide on the north side (392½″ to 464½″ from the west corner), standing about 24″ out past the wall. ⚠ Only its outline is on the plan: the depth is scaled, and the firebox, hearth and chimney are assumed.' },
  ],

  // Dimension lines on the ground outside the walls, as written on the plan.
  dimensions: [
    // north side
    ...[[0, 47.625, '47⅝″'], [47.625, 79.625, '32″'], [79.625, 208, '10′-6″'], [208, 240.5, '32″'], [240.5, 312.5, '6′-0″'],
      [312.5, 348.5, '36″'], [348.5, 392.5, '44″'], [392.5, 464.5, '6′-0″'], [464.5, W, '16″']]
      .map(([a, b, text]) => ({ from: [a, -40], to: [b, -40], text })),
    { from: [0, -64], to: [W, -64], text: '40′-0″', notes: 'Overall, outside faces.' },
    // south side
    ...[[0, 47.5, '47½″'], [47.5, 79.5, '32″'], [127.25, 163.25, '36″'], [217, 241, '2′-0″'], [312.25, 344.25, '32″'],
      [344.25, 364.25, '20″'], [364.25, 404, '36″'], [404, 424, '20″'], [424, 456, '32″'], [456, W, '24″']]
      .map(([a, b, text]) => ({ from: [a, D + 30], to: [b, D + 30], text })),
    { from: [0, D + 52], to: [288, D + 52], text: '24′ to seam' },
    { from: [288, D + 52], to: [W, D + 52], text: '16′' },
    { from: [0, D + 74], to: [W, D + 74], text: '40′-0″', notes: 'Overall, outside faces.' },
    // west side
    ...[[0, 56.5, '4′-8½″'], [56.5, 88.5, '32″'], [88.5, 152.5, '5′-3″'], [152.5, 184.5, '32″'], [184.5, D, '4′-6″']]
      .map(([a, b, text]) => ({ from: [-36, a], to: [-36, b], text })),
    { from: [-60, 0], to: [-60, D], text: '20′-0½″', notes: 'Overall, outside faces.' },
    // east side
    { from: [W + 30, 0], to: [W + 30, 23.75], text: '23¾″' },
    { from: [W + 30, D - 23.75], to: [W + 30, D], text: '23¾″' },
    { from: [W + 52, 0], to: [W + 52, D], text: '19′-9½″', estimate: true, notes: 'As written on the plan for this side; the west side reads 20′-0½″. ⚠ Modeled at 20′-0½″.' },
  ],

  // Things marked on the outside of the walls (no others added).
  fixtures: [
    { id: 'METER', type: 'Electric meter', kind: 'box', x: -5, z: 186, width: 5, depth: 11, height: 14, bottom: 54, color: '#b9bcbf', metal: true, materials: ['meter'],
      notes: 'Marked METER on the plan, on the outside of the west wall near its south end. ⚠ Size and height typical.' },
    ...[['⌽1', 10.5, D, 3, 1.5], ['⌽2', 115, D, 3, 1.5], ['⌽3', -1.5, 222, 1.5, 3]].map(([id, x, z, width, depth]) => ({
      id, type: 'Outdoor outlet (⌽ on the plan)', kind: 'box', x, z, width, depth, height: 4.5, bottom: 18, color: '#d8d8d4', label: false, materials: ['outlet'],
      notes: 'Drawn as ⌽ outside the wall on the plan. ⚠ Assumed a weatherproof outlet; its height is typical.',
    })),
  ],

  // Water service ("H₂O" on the plan): comes up through the slab inside the south wall.
  plumbing: [
    { id: 'H₂O', kind: 'main', type: 'Water service', path: [[286, -18, D + 36], [286, -18, D - EXT - 3], [286, 12, D - EXT - 3]],
      notes: 'Marked H₂O at the south wall, about 24′ from the west end. ⚠ Route below the slab and the stub-up height assumed.' },
  ],

  beams: [],
  vaults: [],
  ceilings: [],
  slopes: [],
  decks: [],
};

export default building;
