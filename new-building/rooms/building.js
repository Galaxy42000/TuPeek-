// ============================================================================
//  3088 DELPS — every number in this file is in INCHES.
//  Existing: the hand-drawn floor plan "3088 DELPS", scale ¼″ = 1′-0″: a 40′-0″ × 20′-0½″
//  shell of concrete block (CMU) outside walls with its doors, windows, storefront and a
//  river stone fireplace.
//  New (designed): a 3-bedroom, 2-bath house with a large kitchen. First floor: 9′
//  ceilings, bedrooms 2 and 3, bath 1, the kitchen open to dining and the living room, and
//  a straight stair. Second floor (`upper`): 400 sq ft of wood-framed rooms on the block
//  walls (primary bedroom and bath, loft, laundry) with vaulted ceilings starting at 9′,
//  and a covered, screened patio over the east half. 5-in-12 gable roof over it all.
//  Modern finishes, recessed LED lighting throughout, pocket doors where a swing door
//  would get in the way.
//
//  Anything marked ⚠ is not written on the plan: it was scaled off the drawing or
//  assumed, and should be measured or confirmed.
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
const H = 15 * C; // 10′-0″ of block (15 courses): the 9′ ceiling, then the second floor's framing on top
const CEIL = 108; // 9′-0″ ceilings on the first floor
const HEAD = 11 * C; // ⚠ 7′-4″ to the top of every door and window opening (11 courses)
const FP0 = 392.5, FP1 = 464.5; // the existing fireplace: 6′-0″ of the north side, 392½″ to 464½″ from the west corner

// Second floor: wood-framed walls on top of the block, 9′-0″ high, ceilings rising with
// the roof from there. 400 sq ft enclosed (the west 20′-0″ × 20′-0½″); the east half is a
// covered, screened patio.
const UP = H; // second floor level, above the first floor
const UH = 108; // 9′-0″ walls upstairs: the vaulted ceilings start at 9′
const EXTU = 6.5; // 2×6 walls with siding and drywall
const SPLIT = 240; // the enclosed rooms end, and the patio starts, 20′-0″ from the west end
const PITCH = 5 / 12; // 5-in-12 roof
const ROOF_DEPTH = 13.5; // roof surface to the vaulted ceiling, measured straight down (2×12 rafters)
// roof surface over the outside face of the eave walls, set so the ceiling meets the
// inside of those walls at 9′-0″ above the second floor
const PLATE = UP + UH + ROOF_DEPTH - PITCH * EXTU;
const RIDGE = PLATE + PITCH * (D / 2); // roof ridge height (see `roof`)

// the stair: 3′-4″ wide, against the bedrooms, climbing north from the side door D3
const ST0 = 127.25, ST1 = 167.25, ST_BOTTOM = 196, ST_TOP = 46;
const P = 4.5; // 2×4 partitions with drywall both sides
// the great room's eye-level view: from the living room, looking west into the kitchen
const GREAT_ROOM = { eye: { pos: [460, 62, 205], target: [230, 42, 50] } };

// windows: ⚠ 4′-0″ tall on a 3′-4″ sill (5 courses up), heads at HEAD
const win = (id, at, width, notes) => ({ id, type: 'window', at, width, bottom: HEAD - 48, height: 48, materials: ['windowTbd'], notes });
// doors: 3′-0″ × 7′-0″ hollow metal, ⚠ height assumed
const door = (id, at, hinge, notes) => ({ id, type: 'door', door: 'swing', hinge, at, width: 36, height: 84, notes });

const building = {
  id: 'building',
  kind: 'house', // built by js/houseBuilder.js
  name: '3088 Delps',
  height: H, // the block walls, up to the second floor
  ceilingHeight: CEIL,
  front: 'south', // ⚠ assumed: the side with two doors and the water service (the Front and Side views look at it)
  construction: 'cmu', // outside walls are concrete block (see blockFraming in js/framingBuilder.js)

  // ground level outside, relative to the floor slab
  grade: -4, // ⚠ assumed: slab 4″ above the ground

  // colours the viewer draws with (textures are generated from these)
  // A modern interior: white walls, black doors and window frames, polished concrete
  // downstairs and white oak upstairs, charcoal flat-panel cabinets with a walnut island.
  palette: {
    walls: '#f2f1ee', // white: painted block and drywall
    cmu: '#a3a19b', // bare grey block outside
    mortar: '#b9b6ae',
    ceiling: '#f7f7f5',
    trim: '#f2f1ee',
    doors: '#2c2e31', // black slab doors
    frames: '#202224', // black door and window frames
    floor: '#a9a8a3', // polished concrete slab
    floorType: 'concrete',
    ground: '#d3d8cf',
    siding: '#34383d', // charcoal vertical siding upstairs
    shingles: '#3a3c40', // dark roof
    fascia: '#2a2c2f',
    soffit: '#2f3236',
    porchCeiling: '#b88d5e', // cedar boards over the patio
    cabinets: '#2f3337', // charcoal flat panels
    island: '#6b4a32', // walnut
    counter: '#eeeeec', // white quartz
    backsplash: '#f3f3f1',
    tileFloor: '#8e8d89', grout: '#7a7975', // porcelain pavers on the patio
    hardware: '#1e1f21', stoolSeat: '#c9b79c', stoolLegs: '#1e1f21', stoolFrame: '#1e1f21', pendant: '#1e1f21',
    treads: '#c19a6b', // white oak stair treads
  },
  style: {
    baseboard: false, // flush, no baseboard (modern)
    doorStyle: 'slab',
    handle: 'bar',
  },
  lighting: 'led', // recessed LED lights in every room (see rooms)
  lightingNotes: '4″ recessed LED wafer lights, 2700–3000 K, dimmable, about 5′ apart; LED strips under the kitchen uppers and under each stair tread; LED-lit bath mirrors. ⚠ Layout to be confirmed by an electrician.',

  // Default materials by kind of surface (keys from rooms/materials.js).
  surfaces: {
    floor: ['concreteSlab'],
    masonry: ['cmuWall'],
    walls: ['cmuWall'],
    ceiling: ['ceilingTbd'],
    windows: ['windowTbd'],
    doors: ['doorSlab'],
    roof: ['roofMetal'],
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

    // ---- first floor, inside walls (new) ----
    // The bedrooms' east wall, along the stair: a door into each bedroom.
    { id: 'Stair wall (west)', inside: 'west', x0: ST0 - P, z0: EXT, x1: ST0, z1: D - EXT, materials: ['drywall'],
      openings: [
        { id: 'BR2 door', type: 'door', door: 'swing', hinge: 'north', at: 10 - EXT, width: 32, height: 84, notes: 'From the passage under the stair landing.' },
        { id: 'BR3 door', type: 'door', door: 'swing', hinge: 'south', at: 198 - EXT, width: 32, height: 84, notes: 'From the foot of the stair, by the side door D3.' },
      ] },
    { id: 'Bedroom wall', inside: 'north', x0: EXT, z0: 112, x1: ST0 - P, z1: 112 + P, materials: ['drywall'], notes: 'Between bedrooms 2 and 3.' },
    // The stair's east wall: the kitchen's tall cabinets against it, bath 1 behind its south end.
    { id: 'Stair wall (east)', inside: 'east', x0: ST1, z0: ST_TOP, x1: ST1 + P, z1: D - EXT, materials: ['drywall'],
      openings: [
        { id: 'Bath 1 door', type: 'door', door: 'pocket', hinge: 'north', at: 198 - ST_TOP, width: 32, height: 84, notes: 'Pocket door, from the foot of the stair.' },
      ] },
    { id: 'Bath 1 north wall', inside: 'south', x0: ST1 + P, z0: 145.5, x1: 249.5, z1: 150, materials: ['drywall'] },
    { id: 'Bath 1 east wall', inside: 'west', x0: 245, z0: 150, x1: 249.5, z1: D - EXT, materials: ['drywall'] },
  ],

  // Rooms: inside faces of their walls. `with`: rooms open to it (shown with it in its view).
  rooms: [
    { name: 'Bedroom 2', x0: EXT, z0: EXT, x1: ST0 - P, z1: 112, views: { eye: { pos: [112, 62, 104], target: [20, 36, 30] } }, notes: 'Windows N1 and W1. Built-in wardrobe.' },
    { name: 'Bedroom 3', x0: EXT, z0: 112 + P, x1: ST0 - P, z1: D - EXT, views: { eye: { pos: [112, 62, 126], target: [20, 36, 200] } }, notes: 'Windows S1 and W2. Built-in wardrobe.' },
    { name: 'Stair hall', x0: ST0, z0: EXT, x1: ST1, z1: D - EXT, menu: false, labelAt: [147, 216], lights: [[147, 26], [147, 214]],
      notes: 'The side door D3 opens at the foot of the stair; a passage under the stair landing leads to bedroom 2 and the kitchen.' },
    { name: 'Bath 1', x0: ST1 + P, z0: 150, x1: 245, z1: D - EXT, lights: [[190, 172], [214, 205]], notes: 'Hall bath: tub with shower, toilet, vanity with an LED mirror. Window S2.' },
    { name: 'Kitchen', x0: ST1 + P, z0: EXT, x1: 335, z1: 145.5, with: ['Dining', 'Living room'], lightSpacing: 54, views: GREAT_ROOM,
      notes: 'Sink under window N2, dishwasher, refrigerator by door D1, a wall of tall pantry cabinets with double wall ovens, and a walnut island with an induction cooktop and seats for three.' },
    { name: 'Dining', x0: 249.5, z0: 145.5, x1: 335, z1: D - EXT, with: ['Kitchen', 'Living room'], lights: [[292, 168], [292, 212]], views: GREAT_ROOM },
    { name: 'Living room', x0: 335, z0: EXT, x1: W - EXT, z1: D - EXT, with: ['Kitchen', 'Dining'], views: { eye: { pos: [250, 62, 200], target: [440, 40, 30] } }, notes: 'Around the river stone fireplace, with the storefront glass to the east and door D4 to the south.' },
  ],

  // Roof (see js/roofBuilder.js). ⚠ Not on the plan: assumed a simple gable roof with its
  // ridge east–west, eaves over the long north and south walls.
  roof: {
    x0: 0, z0: 0, x1: W, z1: D,
    ridge: 'x',
    plate: PLATE, // roof surface over the outside face of the eave walls
    pitch: PITCH,
    overhang: 12, rake: 8, fascia: 6, // ⚠ assumed
    notes: `Gable roof, ${PITCH * 12}-in-12 pitch, ridge running east–west down the middle, over both the rooms and the screened patio upstairs. ⚠ Overhangs and roofing assumed.`,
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
      chimney: { x0: (FP0 + FP1) / 2 - 16, x1: (FP0 + FP1) / 2 + 16, z0: -24, z1: -4, top: Math.ceil(RIDGE + 24) }, // 2′ over the ridge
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

    // ---- first floor furnishings (sizes typical) ----
    // kitchen: sink run on the north wall, tall cabinets against the stair, island
    { id: 'Sink run', type: 'Kitchen cabinets', kind: 'kitchenRun', x: 210, z: EXT, width: 102, depth: 30, facing: 'south', label: 'Sink · DW · fridge',
      parts: [{ kind: 'sink', width: 30 }, { kind: 'dishwasher', width: 24 }, { kind: 'drawers', width: 12 }, { kind: 'fridge', width: 36 }], uppers: [[30, 66]],
      notes: 'Charcoal flat-panel cabinets, white quartz top, undermount sink under window N2, dishwasher, 36″ refrigerator. LED strip under the upper cabinets.' },
    { id: 'Pantry wall', type: 'Tall cabinets', kind: 'kitchenRun', x: ST1 + P, z: 52, width: 90, depth: 24, facing: 'east', tall: 90, label: 'Pantry · ovens',
      parts: [{ kind: 'pantry', width: 30 }, { kind: 'oven', width: 30 }, { kind: 'pantry', width: 30 }], notes: 'Floor-to-ceiling pantry cabinets either side of double wall ovens.' },
    { id: 'Island', type: 'Kitchen island', kind: 'island', x: 236, z: 78, width: 90, depth: 42, facing: 'south', cooktop: true, seats: 3,
      notes: 'Walnut island, 7′-6″ × 3′-6″, white quartz top with waterfall ends, 30″ induction cooktop (downdraft vent), seats for three on the south side.' },
    { id: 'Island pendants', type: 'LED pendant lights', kind: 'pendants', x: 246, z: 92, width: 70, depth: 14, count: 3, bottom: 72, label: false },
    { id: 'Dining table', type: 'Dining table', kind: 'diningTable', x: 256, z: 170, width: 72, depth: 38, facing: 'south', chairs: 6 },
    { id: 'Dining pendant', type: 'LED pendant light', kind: 'pendants', x: 262, z: 182, width: 60, depth: 14, count: 1, bottom: 66, linear: true, label: false },
    // living room, facing the fireplace
    { id: 'Rug', type: 'Rug', kind: 'rug', x: 356, z: 46, width: 108, depth: 132, label: false },
    { id: 'Sofa', type: 'Sofa', kind: 'sofa', x: 366, z: 140, width: 90, depth: 38, facing: 'north' },
    { id: 'Coffee table', type: 'Coffee table', kind: 'coffeeTable', x: 386, z: 92, width: 50, depth: 26, label: false },
    { id: 'Armchair', type: 'Armchair', kind: 'armchair', x: 344, z: 70, width: 32, depth: 34, facing: 'east', label: false },
    // bedrooms 2 and 3
    { id: 'Bed (BR2)', type: 'Queen bed', kind: 'bed', x: 24, z: 32, width: 60, depth: 80, facing: 'north', label: false },
    { id: 'Wardrobe (BR2)', type: 'Built-in wardrobe', kind: 'wardrobe', x: ST0 - P - 24, z: 50, width: 60, depth: 24, facing: 'west', label: false },
    { id: 'Bed (BR3)', type: 'Queen bed', kind: 'bed', x: 24, z: 112 + P, width: 60, depth: 80, facing: 'south', label: false },
    { id: 'Wardrobe (BR3)', type: 'Built-in wardrobe', kind: 'wardrobe', x: ST0 - P - 24, z: 122, width: 60, depth: 24, facing: 'west', label: false },
    // bath 1
    { id: 'Toilet (bath 1)', type: 'Toilet', kind: 'toilet', x: 180, z: 150, width: 19, depth: 28, facing: 'south', label: false },
    { id: 'Vanity (bath 1)', type: 'Vanity', kind: 'vanity', x: 203, z: 150, width: 36, depth: 21, facing: 'south', mirror: 'led', label: false },
    { id: 'Tub (bath 1)', type: 'Tub with shower', kind: 'tub', x: 215, z: D - EXT - 60, width: 60, depth: 30, facing: 'west', label: false },
    // under the stair, facing the passage
    { id: 'Stair storage', type: 'Built-in storage under the stair', kind: 'cabinet', x: ST0, z: ST_TOP + 4, width: 40, depth: 24, height: 84, facing: 'north', label: false },
  ],

  // The stair: 16 risers of 7½″ and 15 treads of 10″, open risers, white oak treads on
  // black steel stringers, an LED strip under each tread.
  stairs: [
    { id: 'Stair', x0: ST0, x1: ST1, bottom: ST_BOTTOM, top: ST_TOP, rise: UP, risers: 16, rail: 'west',
      notes: 'Straight run climbing north from the side door D3 to the second floor. Open risers, white oak treads, black steel stringers and handrail, LED strip under each tread.' },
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

  // ==========================================================================
  //  SECOND FLOOR (new): positions as on the first floor, heights from its floor.
  //  The primary suite: bedroom, bath, laundry and a loft at the top of the stair with
  //  a sliding door out to the screened patio, which takes the east half under the roof.
  // ==========================================================================
  upper: {
    floor: UP,
    height: UH,
    construction: 'frame', // 2×6 walls on the block, charcoal siding outside
    ceilingFollowsRoof: true, // vaulted: 9′-0″ at the walls, rising with the roof
    roofDepth: ROOF_DEPTH,
    ceilingNotes: 'Vaulted: 9′-0″ at the north and south walls, rising with the 5-in-12 roof to about 12′-11″ under the ridge.',
    palette: { floor: '#c9a97c', floorType: 'wood', floorPlankWidth: 7 }, // wide-plank white oak
    surfaces: { floor: ['oakFloor'], walls: ['drywall'], ceiling: ['drywallCeiling'] },
    floorHoles: [{ x0: ST0, z0: ST_TOP, x1: ST1, z1: ST_BOTTOM }], // the stairwell
    footprint: [[0.5, 0.5, W - 0.5, D - 0.5]], // the floor deck, just inside the outside faces
    roofCeilings: [
      { x0: 0, z0: 0, x1: SPLIT, z1: D, id: 'Vaulted ceiling', materials: ['drywallCeiling'] },
      { x0: SPLIT, z0: 0, x1: W, z1: D, id: 'Patio ceiling', type: 'Porch ceiling', material: 'wood', materials: ['porchCeiling'],
        notes: 'Tongue-and-groove cedar boards following the roof.' },
    ],
    walls: [
      // ---- outside walls of the rooms ----
      { id: 'North wall (2nd floor)', exterior: true, inside: 'south', x0: 0, z0: 0, x1: SPLIT, z1: EXTU,
        openings: [
          { id: 'U1', type: 'window', at: 40, width: 60, bottom: 24, height: 72, notes: 'Primary bedroom: tall window, 5′-0″ × 6′-0″ (egress).' },
          { id: 'U2', type: 'window', at: 180, width: 48, bottom: 24, height: 72, notes: 'Loft.' },
        ] },
      { id: 'South wall (2nd floor)', exterior: true, inside: 'north', x0: 0, z0: D - EXTU, x1: SPLIT, z1: D,
        openings: [
          { id: 'U3', type: 'window', at: 30, width: 36, bottom: 60, height: 30, notes: 'Primary bath: high window, obscure glass.' },
          { id: 'U4', type: 'window', at: 190, width: 30, bottom: 54, height: 30, notes: 'Laundry.' },
        ] },
      { id: 'West wall (2nd floor)', exterior: true, inside: 'east', x0: 0, z0: EXTU, x1: EXTU, z1: D - EXTU,
        openings: [
          { id: 'U5', type: 'window', at: 40 - EXTU, width: 60, bottom: 66, height: 30, notes: 'Primary bedroom: clerestory window over the bed.' },
        ] },
      { id: 'Patio wall', exterior: true, inside: 'west', x0: SPLIT - EXTU, z0: EXTU, x1: SPLIT, z1: D - EXTU, notes: 'Between the loft and laundry and the screened patio.',
        openings: [
          { id: 'U6', type: 'door', door: 'slider', at: 16 - EXTU, width: 72, height: 84, notes: '6′-0″ sliding glass door from the loft out to the patio.' },
        ] },
      // ---- the screened patio: 36″ walls with screens above, between posts ----
      ...[
        { id: 'Patio north side', inside: 'south', x0: SPLIT, z0: 0, x1: W, z1: EXTU },
        { id: 'Patio south side', inside: 'north', x0: SPLIT, z0: D - EXTU, x1: W, z1: D },
        { id: 'Patio east side', inside: 'west', x0: W - EXTU, z0: EXTU, x1: W, z1: D - EXTU },
      ].map((w) => {
        const L = w.inside === 'west' ? w.z1 - w.z0 : w.x1 - w.x0, post = 5.5, n = 4, bay = (L - (n + 1) * post) / n;
        return { ...w, exterior: true, bothOut: true, materials: ['porchWall'],
          notes: 'Screened: a 36″ wall (the guard) with insect screen above it, between posts, up to the roof beam.',
          openings: Array.from({ length: n }, (_, i) => ({ id: `${w.id} screen ${i + 1}`, type: 'screen', at: post + i * (bay + post), width: bay, bottom: 36, height: UH - 36 - 6, materials: ['screen'] })) };
      }),
      // ---- inside walls ----
      { id: 'Stair wall (west, 2nd floor)', inside: 'west', x0: ST0 - P, z0: EXTU, x1: ST0, z1: D - EXTU,
        openings: [
          { id: 'Bedroom door', type: 'door', door: 'pocket', hinge: 'south', at: 2, width: 32, height: 84, notes: 'Pocket door from the loft.' },
        ] },
      { id: 'Bedroom | bath wall', inside: 'north', x0: EXTU, z0: 148, x1: ST0 - P, z1: 148 + P,
        openings: [
          { id: 'Bath door', type: 'door', door: 'pocket', hinge: 'west', at: 84 - EXTU, width: 30, height: 84, notes: 'Pocket door into the primary bath.' },
        ] },
      { id: 'Stair wall (east, 2nd floor)', inside: 'east', x0: ST1, z0: 102.5, x1: ST1 + P, z1: ST_BOTTOM },
      { id: 'Stair wall (south, 2nd floor)', inside: 'south', x0: ST0, z0: ST_BOTTOM, x1: ST1 + P, z1: ST_BOTTOM + P },
      { id: 'Loft | laundry wall', inside: 'south', x0: ST1 + P, z0: 98, x1: SPLIT - EXTU, z1: 102.5,
        openings: [
          { id: 'Laundry door', type: 'door', door: 'pocket', hinge: 'west', at: 202 - ST1 - P, width: 28, height: 84, notes: 'Pocket door into the laundry.' },
        ] },
    ],
    rooms: [
      { name: 'Primary bedroom', x0: EXTU, z0: EXTU, x1: ST0 - P, z1: 148, views: { eye: { pos: [114, 62, 140], target: [10, 50, 40] } }, notes: 'Vaulted ceiling. Tall north window U1 and a clerestory U5 over the bed; built-in wardrobe; pocket doors to the loft and the bath.' },
      { name: 'Primary bath', x0: EXTU, z0: 148 + P, x1: ST0 - P, z1: D - EXTU, notes: 'Double vanity with an LED mirror, walk-in glass shower, toilet. High window U3.' },
      { name: 'Loft', x0: ST0, z0: EXTU, x1: SPLIT - EXTU, z1: 98, labelAt: [202, 60], lights: [[147, 26], [202, 30], [202, 76]],
        notes: 'At the top of the stair, with a desk under window U2 and a 6′ sliding door to the patio. Glass guard along the stairwell.' },
      { name: 'Laundry', x0: ST1 + P, z0: 102.5, x1: SPLIT - EXTU, z1: D - EXTU, lights: [[202, 140], [202, 205]], notes: 'Washer and dryer under a folding counter, window U4; opens to the linen closet.' },
      { name: 'Linen closet', x0: ST0, z0: ST_BOTTOM + P, x1: ST1 + P, z1: D - EXTU, menu: false, lights: [[149, 217]], label: false },
      { name: 'Screened patio', x0: SPLIT, z0: EXTU, x1: W - EXTU, z1: D - EXTU, floor: 'tile', materials: ['patioFloor'], lightSpacing: 66,
        views: { eye: { pos: [258, 62, 220], target: [460, 40, 30] } },
        notes: 'Covered by the main roof and enclosed with insect screens above 36″ walls. Porcelain pavers on a waterproof deck; cedar ceiling with LED lights.' },
    ],
    fixtures: [
      // primary bedroom
      { id: 'Bed (primary)', type: 'Queen bed', kind: 'bed', x: EXTU, z: 36, width: 60, depth: 80, facing: 'east', label: false },
      ...[18, 98].map((z) => ({ id: `Nightstand ${z}`, type: 'Nightstand', kind: 'nightstand', x: EXTU, z, width: 16, depth: 18, facing: 'east', label: false })),
      { id: 'Wardrobe (primary)', type: 'Built-in wardrobe, sliding doors', kind: 'wardrobe', x: EXTU, z: 124, width: 54, depth: 24, facing: 'north', label: false },
      // primary bath
      { id: 'Double vanity', type: 'Double vanity', kind: 'vanity', x: EXTU, z: 156, width: 60, depth: 22, facing: 'east', mirror: 'led', mirrorWidth: 48, label: false },
      { id: 'Shower', type: 'Walk-in shower', kind: 'shower', x: 74, z: 186, width: ST0 - P - 74, depth: 48, facing: 'north', label: false },
      { id: 'Toilet (primary bath)', type: 'Toilet', kind: 'toilet', x: 40, z: D - EXTU - 28, width: 19, depth: 28, facing: 'north', label: false },
      // loft
      { id: 'Desk', type: 'Desk', kind: 'desk', x: 178, z: EXTU, width: 50, depth: 24, facing: 'south', label: false },
      { id: 'Lounge chair (loft)', type: 'Lounge chair', kind: 'loungeChair', x: 180, z: 52, width: 30, depth: 32, facing: 'east', label: false },
      // laundry and linen
      { id: 'Washer & dryer', type: 'Washer and dryer, folding counter over', kind: 'washerDryer', x: 176, z: D - EXTU - 30, width: 56, depth: 30, facing: 'north', label: 'W/D' },
      { id: 'Linen cabinet', type: 'Linen cabinet', kind: 'wardrobe', x: ST0 + 2, z: D - EXTU - 20, width: 40, depth: 20, height: 90, facing: 'north', label: false },
      // patio
      { id: 'Patio table', type: 'Outdoor dining table', kind: 'bistroTable', x: 290, z: 100, width: 60, depth: 36, facing: 'south', chairs: 4, label: false },
      { id: 'Outdoor sofa', type: 'Outdoor sofa', kind: 'sofa', x: 380, z: 184, width: 84, depth: 34, facing: 'north', light: true, label: false },
      ...[384, 430].map((x) => ({ id: `Lounge chair ${x}`, type: 'Outdoor lounge chair', kind: 'loungeChair', x, z: 40, width: 30, depth: 32, facing: 'south', label: false })),
    ],
    guards: [
      { id: 'Stair guard', from: [ST1 + 1, ST_TOP], to: [ST1 + 1, 102.5], height: 42, notes: 'Glass guard along the stairwell, 42″ high.' },
    ],
    stairLabel: { text: 'DN ↓', at: [147, 80] },
  },
};

export default building;
