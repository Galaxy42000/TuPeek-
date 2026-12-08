// ============================================================================
//  3088 DELPS — every number in this file is in INCHES.
//  Existing: the hand-drawn floor plan "3088 DELPS", scale ¼″ = 1′-0″: a 40′-0″ × 20′-0½″
//  shell of concrete block (CMU) outside walls with its doors, windows, storefront and a
//  river stone fireplace (removed in the new design: its opening is filled with block).
//  New: a 3-bedroom, 2-bath house. First floor from the owner's sketch: 9′ ceilings,
//  bedroom 1 and bath 1 at the west end, the stair between them and one open kitchen,
//  dining and living space. Second floor (`upper`, designed to suit): wood-framed rooms on
//  the block walls round the stairwell (bedrooms 2 and 3, bath 2, laundry, a sitting nook)
//  with vaulted ceilings starting at 9′, and a covered, screened patio at the east end.
//  5-in-12 gable roof over it all.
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

// Second floor: wood-framed walls on top of the block, 9′-0″ high, ceilings rising with
// the roof from there. 400 sq ft enclosed (the west 20′-0″ × 20′-0½″); the east half is a
// covered, screened patio.
// Second floor structure: 2×12 Douglas fir-larch No. 1 joists at 12″ on centre clear-span
// north–south between the block walls (18′-9¼″), hung on 2×12 ledgers bolted to the inside
// of the grouted top course, tops level with the top of the block (see STRUCTURE.md). With
// ¾″ subfloor and ¾″ oak, the second floor sits 1½″ above the block: 10′-1½″ floor to floor.
const JOIST = 11.25; // 2×12
const UP = H + 1.5; // second floor level (finished), above the first floor
const UH = 108; // 9′-0″ walls upstairs: the vaulted ceilings start at 9′
const EXTU = 6.5; // 2×6 walls with siding and drywall
const SPLIT = 300; // the enclosed rooms end, and the patio starts, 25′-0″ from the west end
const PITCH = 5 / 12; // 5-in-12 roof
const ROOF_DEPTH = 12; // roof surface to the vaulted ceiling, measured straight down: 2×10 rafters (R-30 insulation), sheathing, metal roofing and ½″ drywall
// roof surface over the outside face of the eave walls, set so the ceiling meets the
// inside of those walls at 9′-0″ above the second floor
const PLATE = UP + UH + ROOF_DEPTH - PITCH * EXTU;

// the stair (from the owner's first floor sketch): 3′-6″ wide between its walls, east of
// bedroom 1, climbing north from the side door D3 to the second floor
const ST0 = 152.5, ST1 = 194.5, ST_BOTTOM = 193, ST_TOP = 43;
const P = 4.5; // 2×4 partitions with drywall both sides
// the open room's eye-level view: from the living area, looking east to the kitchen
const GREAT_ROOM = { eye: { pos: [212, 62, 222], target: [455, 42, 70] } };

// windows: ⚠ 4′-0″ tall on a 3′-4″ sill (5 courses up), heads at HEAD
const win = (id, at, width, notes) => ({ id, type: 'window', at, width, bottom: HEAD - 48, height: 48, materials: ['windowTbd'], notes });
// doors: 3′-0″ × 7′-0″ hollow metal, ⚠ height assumed
// entry doors: full-lite glass in a fiberglass border (stiles and rails), 3′-0″ × 7′-0″
const door = (id, at, hinge, notes) => ({ id, type: 'door', door: 'swing', hinge, at, width: 36, height: 84, lites: 1, glass: 'clear', frame: 'fiberglass', materials: ['glassEntryDoor'], notes });

const building = {
  id: 'building',
  kind: 'house', // built by js/houseBuilder.js
  name: '3088 Delps · Version 1',
  versionLabel: 'Version 1',
  height: H, // the block walls, up to the second floor
  ceilingHeight: CEIL,
  front: 'south', // ⚠ assumed: the side with two doors and the water service (the Front and Side views look at it)
  construction: 'cmu', // outside walls are concrete block (see blockFraming in js/framingBuilder.js)

  // ground level outside, relative to the floor slab
  grade: -4, // ⚠ assumed: slab 4″ above the ground

  // colours the viewer draws with (textures are generated from these)
  // A modern interior: white walls, black doors and window frames, polished concrete
  // downstairs and white oak upstairs, natural maple flat-panel cabinets throughout.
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
    roofType: 'metal', // standing-seam metal roof (every version)
    roofMetal: '#f4f4f2', // white
    shingles: '#3a3c40',
    fascia: '#2a2c2f',
    soffit: '#2f3236',
    porchCeiling: '#b88d5e', // cedar boards over the patio
    cabinets: '#dcbd8f', // natural maple flat panels (clear finish), every cabinet
    island: '#dcbd8f',
    cabinetGrain: true, // show the maple grain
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
    // (208″ to 240½″), 6′-0″, door 36″ (from 312½″), 44″, the fireplace 6′-0″ wide, 16″
    // to the corner. The fireplace is removed and its opening filled with block.
    { id: 'North wall', exterior: true, inside: 'south', x0: 0, z0: 0, x1: W, z1: EXT,
      notes: 'Concrete block, under the north eave of the roof. The existing river stone fireplace (392½″ to 464½″ from the west corner) is taken out and its 6′-0″ opening filled with block to match. ⚠ The block infill and the patch where the chimney stood to be detailed.',
      openings: [
        win('N1', 47.625, 32, 'From 47⅝″ to about 80″ from the west corner (the plan marks 80¼″ at its east side).'),
        win('N2', 208, 32, 'From 208″ to about 240″ from the west corner (the plan marks 240½″ at its east side).'),
        door('D1', 312.5, 'west', 'Starts 312½″ from the west corner. Swings in, hinged on the west jamb, as drawn.'),
      ] },
    // South side, west → east: 47½″, window 32″, wall, door 36″, wall, window 2′-0″, wall,
    // window 32″, 20″, door 36″, 20″, window 32″, 24″ to the corner (from the east end:
    // 24″, 56″, 76″, 115¾″, 135¾″). A seam in the concrete 24′ from the west end.
    { id: 'South wall', exterior: true, inside: 'north', x0: 0, z0: D - EXT, x1: W, z1: D,
      notes: 'Concrete block. Water service (H₂O) comes in near the middle, at the seam in the slab.',
      openings: [
        win('S1', 47.5, 32, 'Starts 47½″ from the west corner.'),
        door('D3', 127.25, 'west', 'Swings in, hinged on the west jamb, as on the first floor sketch. ⚠ Position scaled off the plan (no figure for the walls either side).'),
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
        { id: 'SF', type: 'window', kind: 'Storefront window', at: 23.75 - EXT, width: D - 2 * 23.75, bottom: 36, height: HEAD - 36, grid: [4, 1], materials: ['storefront'],
          notes: 'Four equal lights between three mullions, as drawn. Sill 3′-0″ above the floor (just over the kitchen counters, 36″), head at 7′-4″; the opening below the sill filled with block.' },
      ] },

    // ---- first floor, inside walls (as on the owner's first floor sketch) ----
    { id: 'Bedroom 1 east wall', inside: 'west', x0: ST0 - P, z0: EXT, x1: ST0, z1: 152, materials: ['drywall'], notes: 'Along the stair; the closet under the stair landing opens off the bedroom.',
      openings: [
        { id: 'Closet door', type: 'door', door: 'pocket', hinge: 'south', at: 10 - EXT, width: 30, height: 84, notes: 'Pocket door to the closet under the stair landing.' },
      ] },
    { id: 'Bedroom 1 south wall', inside: 'north', x0: EXT, z0: 152, x1: ST0, z1: 152 + P, materials: ['drywall'],
      openings: [
        { id: 'BR1 door', type: 'door', door: 'swing', hinge: 'east', at: 114 - EXT, width: 32, height: 84, notes: 'From the entry at the foot of the stair, swinging into the bedroom, as sketched.' },
      ] },
    { id: 'Closet south wall', inside: 'north', x0: ST0, z0: ST_TOP, x1: ST1, z1: ST_TOP + P, materials: ['drywall'], notes: 'Under the top of the stair.' },
    { id: 'Stair east wall', inside: 'east', x0: ST1, z0: EXT, x1: ST1 + P, z1: 156, materials: ['drywall'], notes: 'From the north wall to just short of the bottom steps, as sketched.' },
    { id: 'Bath 1 east wall', inside: 'west', x0: 112, z0: 152 + P, x1: 116.5, z1: D - EXT, materials: ['drywall'],
      openings: [
        { id: 'Bath 1 door', type: 'door', door: 'pocket', hinge: 'north', at: 202 - 152 - P, width: 28, height: 84, notes: 'Pocket door from the entry, as sketched.' },
      ] },
  ],

  // Rooms: inside faces of their walls. `with`: rooms open to it (shown with it in its view).
  rooms: [
    { name: 'Bedroom 1', x0: EXT, z0: EXT, x1: ST0 - P, z1: 152, views: { eye: { pos: [140, 62, 140], target: [20, 36, 40] } },
      notes: 'Windows N1 and W1; a closet under the stair landing. As on the first floor sketch.' },
    { name: 'Closet', x0: ST0, z0: EXT, x1: ST1, z1: ST_TOP, menu: false, label: false, lights: [[173, 25]] },
    { name: 'Bath 1', x0: EXT, z0: 152 + P, x1: 112, z1: D - EXT, lights: [[40, 180], [80, 205]],
      notes: 'Corner shower, toilet and a vanity with an LED mirror, windows W2 and S1; pocket door from the entry. As sketched.' },
    // one open space: the entry at the foot of the stair, living, dining and the kitchen
    { name: 'Kitchen, dining & living', x0: 116.5, z0: EXT, x1: W - EXT, z1: D - EXT, except: [{ x0: 116.5, z0: EXT, x1: ST1 + P, z1: 152 + P }],
      labelAt: [300, 150], views: GREAT_ROOM,
      notes: 'One open space, as on the first floor sketch: the entry and stair at its west end, the living area, dining by windows S2 and S3, and the kitchen: a counter from the refrigerator by door D1 round the north-east corner and down the east wall, and the island.' },
  ],

  // Roof (see js/roofBuilder.js). ⚠ Not on the plan: assumed a simple gable roof with its
  // ridge east–west, eaves over the long north and south walls.
  roof: {
    x0: 0, z0: 0, x1: W, z1: D,
    ridge: 'x',
    plate: PLATE, // roof surface over the outside face of the eave walls
    rafterDepth: 9.25, rafterSpacing: 16, // 2×10 rafters at 16″ on centre, deep enough for R-30 insulation (with a vent space)
    ridgeBeam: { width: 5.125, depth: 11.875 }, // structural ridge beam (vaulted ceilings: no ceiling ties) ⚠ to be engineered, with its posts
    pitch: PITCH,
    overhang: 12, rake: 8, fascia: 6, // ⚠ assumed
    notes: `Gable roof, ${PITCH * 12}-in-12 pitch, ridge running east–west down the middle, over both the rooms and the screened patio upstairs. ⚠ Overhangs and roofing assumed.`,
  },

  // Control joint ("SEEM IN CONC" on the plan): 24′ from the west end, 16′ from the east.
  slabJoints: [
    { id: 'Seam in concrete', from: [288, EXT], to: [288, D - EXT], notes: 'Seam (joint) in the concrete slab, 24′-0″ from the west end and 16′-0″ from the east end, as written on the plan.' },
  ],

  // The existing river stone fireplace is removed (see the north wall).
  fireplaces: [],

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

    // modern awning along the south side: flat black steel canopy at 8′-0″, 3′-6″ deep,
    // over both doors and the windows, held by tie rods to the wall
    { id: 'Awning', type: 'Awning (south side)', kind: 'awning', x: 24, z: D, width: W - 48, depth: 42, facing: 'south', bottom: 96, thickness: 8, rodTop: 116, materials: ['awning'],
      notes: 'Flat cantilevered canopy, 3′-6″ deep and 38′-0″ long, 8′-0″ above the floor (clear of the door and window heads at 7′-4″): black powder-coated steel frame and deck with a 1-in-12 fall hidden in the frame, cedar slat soffit with LED downlights, black steel tie rods to the wall. ⚠ Size and fixing to the block wall to be engineered.' },

    // the same awning over door D1 on the north side: 7′-0″ long, centred on the door
    { id: 'Awning (north)', type: 'Awning (north door)', kind: 'awning', x: 330.5 - 42, z: -42, width: 84, depth: 42, facing: 'north', bottom: 96, thickness: 8, rodTop: 116, materials: ['awning'],
      notes: 'Matches the south awning: flat cantilevered canopy, 7′-0″ long and 3′-6″ deep, 8′-0″ above the floor, centred over door D1. Black steel, cedar slat soffit with LED downlights, tie rods to the wall. ⚠ Fixing to the block wall to be engineered.' },

    // ---- first floor furnishings, from the sketch where it shows them (sizes typical) ----
    // kitchen: counters along the east side, an island, the refrigerator by door D1
    { id: 'Refrigerator', type: 'Refrigerator', kind: 'kitchenRun', x: 348.5, z: EXT, width: 36, depth: 30, facing: 'south', label: 'Fridge',
      parts: [{ kind: 'fridge', width: 36 }], notes: 'By door D1, where the sketch shows a box. ⚠ Assumed the refrigerator.' },
    // the counter runs from the refrigerator along the north wall (where the fireplace was),
    // round the corner and down the east wall
    { id: 'Kitchen counter (north)', type: 'Kitchen cabinets', kind: 'kitchenRun', x: 384.5, z: EXT, width: W - EXT - 384.5, depth: 25.5, facing: 'south', label: 'Kitchen counter',
      parts: [{ kind: 'drawers', width: 30 }, { kind: 'base', width: 30 }, { kind: 'base', width: W - EXT - 384.5 - 60 }], uppers: [[0, W - EXT - 384.5 - 25.5]],
      notes: 'From the refrigerator to the north-east corner, on the wall where the fireplace was: natural maple flat-panel cabinets, white quartz top, upper cabinets with an LED strip under them.' },
    { id: 'Kitchen counter (east)', type: 'Kitchen cabinets', kind: 'kitchenRun', x: W - EXT - 25.5, z: EXT + 25.5, width: D - 2 * EXT - 51, depth: 25.5, facing: 'west', label: false,
      parts: [{ kind: 'drawers', width: 30 }, { kind: 'base', width: D - 2 * EXT - 51 - 153 }, { kind: 'dishwasher', width: 24 }, { kind: 'sink', width: 36 }, { kind: 'base', width: 33 }, { kind: 'drawers', width: 30 }],
      notes: 'Down the east wall to the south-east corner, with the sink and dishwasher. The storefront sill is 3′-0″ up, at the counter top.' },
    // round the south-east corner and along the south wall toward the entry door D4
    // (stopping 4″ past its jamb, clear of the door's swing)
    { id: 'Kitchen counter (south)', type: 'Kitchen cabinets', kind: 'kitchenRun', x: 406, z: D - EXT - 25.5, width: W - EXT - 406, depth: 25.5, facing: 'north', label: false,
      parts: [{ kind: 'drawers', width: 30 }, { kind: 'base', width: W - EXT - 406 - 30 }],
      notes: 'The counter wrapped round the south-east corner and along the south wall toward door D4, ending clear of the door\'s swing; window S4 sits over it.' },
    { id: 'Island', type: 'Kitchen island', kind: 'island', x: 355, z: 88, width: 72, depth: 48, facing: 'west', cooktop: true, seats: 3,
      notes: 'Where the sketch shows a square: natural maple, 6′-0″ × 4′-0″, white quartz top with waterfall ends, 30″ induction cooktop with a downdraft vent (no hood against the glass), seats on the west side. ⚠ Size scaled off the sketch.' },
    { id: 'Island pendants', type: 'LED pendant lights', kind: 'pendants', x: 372, z: 92, width: 14, depth: 64, facing: 'east', count: 3, bottom: 72, label: false },
    // dining and living
    { id: 'Dining table', type: 'Dining table', kind: 'diningTable', x: 246, z: 178, width: 60, depth: 36, facing: 'south', chairs: 4, label: false },
    { id: 'Dining pendant', type: 'LED pendant light', kind: 'pendants', x: 246, z: 189, width: 60, depth: 14, count: 1, bottom: 66, linear: true, label: false },
    { id: 'Rug', type: 'Rug', kind: 'rug', x: 214, z: 36, width: 112, depth: 116, label: false },
    { id: 'Sofa', type: 'Sofa', kind: 'sofa', x: 292, z: 50, width: 90, depth: 38, facing: 'west', label: false },
    { id: 'Coffee table', type: 'Coffee table', kind: 'coffeeTable', x: 244, z: 70, width: 50, depth: 26, facing: 'east', label: false },
    { id: 'TV console', type: 'TV and console', kind: 'tvConsole', x: ST1 + P, z: 60, width: 72, depth: 16, facing: 'east', label: false },
    // bedroom 1
    { id: 'Bed (BR1)', type: 'Queen bed', kind: 'bed', x: 30, z: 72, width: 60, depth: 80, facing: 'north', label: false },
    ...[12, 92].map((x) => ({ id: `Nightstand BR1 ${x}`, type: 'Nightstand', kind: 'nightstand', x, z: 134, width: 16, depth: 18, facing: 'north', label: false })),
    // bath 1, as sketched
    { id: 'Shower (bath 1)', type: 'Corner shower', kind: 'cornerShower', x: EXT, z: D - EXT, corner: 'south-west', size: 36, label: false },
    { id: 'Toilet (bath 1)', type: 'Toilet', kind: 'toilet', x: EXT, z: 166, width: 19, depth: 28, facing: 'east', label: false },
    { id: 'Vanity (bath 1)', type: 'Vanity', kind: 'vanity', x: 60, z: 152 + P, width: 40, depth: 21, facing: 'south', mirror: 'led', label: false },
  ],

  // The stair: 16 risers of 7½″ and 15 treads of 10″, open risers, white oak treads on
  // black steel stringers, an LED strip under each tread.
  stairs: [
    { id: 'Stair', x0: ST0, x1: ST1, bottom: ST_BOTTOM, top: ST_TOP, rise: UP, risers: 16, rail: 'west',
      notes: 'Straight run climbing north from the entry at door D3 to the second floor, as on the first floor sketch. Open risers, white oak treads, black steel stringers and handrail, LED strip under each tread.' },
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
  //  Two bedrooms and bath 2 round the stairwell: a hall rings it (landing, east side,
  //  south end); bath 2, the laundry and a sitting nook with the sliding door to the
  //  screened patio are east of the hall. Enclosed: the west 25′-0″ (about 500 sq ft);
  //  the screened patio takes the east 15′-0″ under the roof.
  // ==========================================================================
  upper: {
    floor: UP,
    height: UH,
    construction: 'frame', // 2×6 walls on the block, charcoal siding outside
    ceilingFollowsRoof: true, // vaulted: 9′-0″ at the walls, rising with the roof
    roofDepth: ROOF_DEPTH,
    wallDrop: UP - H, // outside walls start on the block, below the finished floor
    floorFraming: { x0: EXT, x1: W - EXT, z0: EXT + 1.5, z1: D - EXT - 1.5, top: H, depth: JOIST, spacing: 12, ledger: true,
      notes: '2×12 Douglas fir-larch No. 1 joists at 12″ on centre, clear span 18′-9¼″ north–south between the block walls, hung in joist hangers from 2×12 pressure-treated ledgers anchored to the grouted top course of the block; ¾″ T&G subfloor glued and screwed. Stairwells framed with tripled (long openings) or doubled trimmers and headers on hangers. Designed for 40 psf live load and 15 psf dead (25 psf at tiled baths and the patio), L/360. See STRUCTURE.md. ⚠ To be checked by an engineer.' },
    ceilingNotes: 'Vaulted: 9′-0″ at the north and south walls, rising with the 5-in-12 roof to about 12′-11″ under the ridge.',
    palette: { floor: '#c9a97c', floorType: 'wood', floorPlankWidth: 7 }, // wide-plank white oak
    surfaces: { floor: ['oakFloor'], walls: ['drywall'], ceiling: ['drywallCeiling'] },
    floorHoles: [{ x0: ST0, z0: ST_TOP, x1: ST1, z1: ST_BOTTOM }], // the stairwell
    skylights: [[65, 40, 89, 80], [65, 160, 89, 200]], // a 2′ × 4′ skylight over each upstairs bedroom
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
          { id: 'U1', type: 'window', at: 30, width: 60, bottom: 24, height: 72, notes: 'Bedroom 2: tall window, 5′-0″ × 6′-0″ (egress).' },
          { id: 'U2', type: 'window', at: 200, width: 30, bottom: 36, height: 60, notes: 'At the top of the stair.' },
          { id: 'U3', type: 'window', at: 252, width: 30, bottom: 60, height: 30, notes: 'Bath 2: high window, obscure glass.' },
        ] },
      { id: 'South wall (2nd floor)', exterior: true, inside: 'north', x0: 0, z0: D - EXTU, x1: SPLIT, z1: D,
        openings: [
          { id: 'U4', type: 'window', at: 80, width: 48, bottom: 24, height: 72, notes: 'Bedroom 3 (egress).' },
          { id: 'U5', type: 'window', at: 245, width: 40, bottom: 24, height: 72, notes: 'Sitting nook.' },
        ] },
      { id: 'West wall (2nd floor)', exterior: true, inside: 'east', x0: 0, z0: EXTU, x1: EXTU, z1: D - EXTU,
        openings: [
          { id: 'U6', type: 'window', at: 150 - EXTU, width: 48, bottom: 24, height: 72, notes: 'Bedroom 3.' },
        ] },
      { id: 'Patio wall', exterior: true, inside: 'west', x0: SPLIT - EXTU, z0: EXTU, x1: SPLIT, z1: D - EXTU, notes: 'Between bath 2, the laundry and the sitting nook and the screened patio.',
        openings: [
          { id: 'U7', type: 'door', door: 'slider', at: 172 - EXTU, width: 60, height: 84, notes: '5′-0″ sliding glass door from the sitting nook out to the patio.' },
        ] },
      // ---- the screened patio: 36″ walls with screens above, between posts ----
      ...[
        { id: 'Patio north side', inside: 'south', x0: SPLIT, z0: 0, x1: W, z1: EXTU },
        { id: 'Patio south side', inside: 'north', x0: SPLIT, z0: D - EXTU, x1: W, z1: D },
        { id: 'Patio east side', inside: 'west', x0: W - EXTU, z0: EXTU, x1: W, z1: D - EXTU },
      ].map((w) => {
        const L = w.inside === 'west' ? w.z1 - w.z0 : w.x1 - w.x0, post = 5.5, n = L > 200 ? 4 : 3, bay = (L - (n + 1) * post) / n;
        return { ...w, exterior: true, bothOut: true, materials: ['porchWall'],
          notes: 'Screened: a 36″ wall (the guard) with insect screen above it, between posts, up to the roof beam.',
          openings: Array.from({ length: n }, (_, i) => ({ id: `${w.id} screen ${i + 1}`, type: 'screen', at: post + i * (bay + post), width: bay, bottom: 36, height: UH - 36 - 6, materials: ['screen'] })) };
      }),
      // ---- inside walls ----
      { id: 'Bedrooms east wall (2nd floor)', inside: 'west', x0: ST0 - P, z0: EXTU, x1: ST0, z1: D - EXTU,
        openings: [
          { id: 'BR2 door', type: 'door', door: 'pocket', hinge: 'south', at: 8 - EXTU, width: 32, height: 84, notes: 'Pocket door from the stair landing.' },
          { id: 'BR3 door', type: 'door', door: 'pocket', hinge: 'north', at: 199 - EXTU, width: 32, height: 84, notes: 'Pocket door from the hall at the south end of the stairwell.' },
        ] },
      { id: 'Bedroom wall (2nd floor)', inside: 'north', x0: EXTU, z0: 118, x1: ST0 - P, z1: 118 + P },
      { id: 'Hall east wall (2nd floor)', inside: 'west', x0: 232.5, z0: EXTU, x1: 237, z1: 169.5,
        openings: [
          { id: 'Bath 2 door', type: 'door', door: 'pocket', hinge: 'north', at: 50 - EXTU, width: 30, height: 84, notes: 'Pocket door from the hall.' },
          { id: 'Laundry door', type: 'door', door: 'pocket', hinge: 'north', at: 125 - EXTU, width: 28, height: 84, notes: 'Pocket door from the hall.' },
        ] },
      { id: 'Bath 2 | laundry wall', inside: 'north', x0: 237, z0: 110, x1: SPLIT - EXTU, z1: 110 + P },
      { id: 'Laundry | nook wall', inside: 'north', x0: 237, z0: 165, x1: SPLIT - EXTU, z1: 165 + P },
    ],
    rooms: [
      { name: 'Bedroom 2', x0: EXTU, z0: EXTU, x1: ST0 - P, z1: 118, views: { eye: { pos: [140, 62, 112], target: [20, 50, 30] } },
        notes: 'Vaulted ceiling, tall north window U1, built-in wardrobe; pocket door from the stair landing.' },
      { name: 'Bedroom 3', x0: EXTU, z0: 118 + P, x1: ST0 - P, z1: D - EXTU, views: { eye: { pos: [140, 62, 128], target: [20, 50, 220] } },
        notes: 'Vaulted ceiling, windows U4 (south) and U6 (west), built-in wardrobe; pocket door from the hall.' },
      { name: 'Hall', x0: ST0, z0: EXTU, x1: 232.5, z1: D - EXTU, menu: false, labelAt: [214, 120], lights: [[173, 25], [214, 70], [214, 140], [214, 214], [173, 214]],
        notes: 'Round the stairwell, with glass guards along its open sides.' },
      { name: 'Bath 2', x0: 237, z0: EXTU, x1: SPLIT - EXTU, z1: 110, lights: [[265, 25], [255, 80]], notes: 'Shower with glass, vanity with an LED mirror, toilet; high window U3.' },
      { name: 'Laundry', x0: 237, z0: 110 + P, x1: SPLIT - EXTU, z1: 165, lights: [[265, 140]], notes: 'Washer and dryer under a folding counter.' },
      { name: 'Sitting nook', x0: 237, z0: 165 + P, x1: SPLIT - EXTU, z1: D - EXTU, lights: [[265, 200]], notes: 'Open to the hall, with window U5 and the sliding door U7 to the screened patio.' },
      { name: 'Screened patio', x0: SPLIT, z0: EXTU, x1: W - EXTU, z1: D - EXTU, floor: 'tile', materials: ['patioFloor'], lightSpacing: 62,
        views: { eye: { pos: [312, 62, 222], target: [465, 40, 30] } },
        notes: 'Covered by the main roof and enclosed with insect screens above 36″ walls. Porcelain pavers on a waterproof deck; cedar ceiling with LED lights.' },
    ],
    fixtures: [
      // bedroom 2
      { id: 'Bed (BR2)', type: 'Queen bed', kind: 'bed', x: 50, z: 38, width: 60, depth: 80, facing: 'north', label: false },
      ...[32, 112].map((x) => ({ id: `Nightstand BR2 ${x}`, type: 'Nightstand', kind: 'nightstand', x, z: 100, width: 16, depth: 18, facing: 'north', label: false })),
      { id: 'Wardrobe (BR2)', type: 'Built-in wardrobe', kind: 'wardrobe', x: EXTU, z: 14, width: 60, depth: 24, facing: 'east', label: false },
      // bedroom 3
      { id: 'Bed (BR3)', type: 'Queen bed', kind: 'bed', x: 50, z: 118 + P, width: 60, depth: 80, facing: 'south', label: false },
      ...[32, 112].map((x) => ({ id: `Nightstand BR3 ${x}`, type: 'Nightstand', kind: 'nightstand', x, z: 118 + P, width: 16, depth: 18, facing: 'south', label: false })),
      { id: 'Wardrobe (BR3)', type: 'Built-in wardrobe', kind: 'wardrobe', x: EXTU, z: D - EXTU - 24, width: 48, depth: 24, facing: 'north', label: false },
      // bath 2
      { id: 'Shower (bath 2)', type: 'Shower', kind: 'shower', x: 237, z: EXTU, width: SPLIT - EXTU - 237, depth: 36, facing: 'south', label: false },
      { id: 'Vanity (bath 2)', type: 'Vanity', kind: 'vanity', x: SPLIT - EXTU - 22, z: 46, width: 36, depth: 22, facing: 'west', mirror: 'led', label: false },
      { id: 'Toilet (bath 2)', type: 'Toilet', kind: 'toilet', x: 245, z: 82, width: 19, depth: 28, facing: 'north', label: false },
      // laundry (the sitting nook is left clear in front of the sliding door)
      { id: 'Washer & dryer', type: 'Washer and dryer, folding counter over', kind: 'washerDryer', x: SPLIT - EXTU - 30, z: 114.5, width: 50, depth: 30, facing: 'west', label: 'W/D' },
      // patio
      { id: 'Patio table', type: 'Outdoor dining table', kind: 'bistroTable', x: 330, z: 100, width: 60, depth: 36, facing: 'south', chairs: 4, label: false },
      { id: 'Outdoor sofa', type: 'Outdoor sofa', kind: 'sofa', x: 380, z: 184, width: 84, depth: 34, facing: 'north', light: true, label: false },
      ...[384, 430].map((x) => ({ id: `Lounge chair ${x}`, type: 'Outdoor lounge chair', kind: 'loungeChair', x, z: 40, width: 30, depth: 32, facing: 'south', label: false })),
    ],
    guards: [
      { id: 'Stair guard (east)', from: [ST1 + 1, ST_TOP], to: [ST1 + 1, ST_BOTTOM], height: 42, notes: 'Glass guard along the stairwell, 42″ high.' },
      { id: 'Stair guard (south)', from: [ST0, ST_BOTTOM + 1], to: [ST1 + 2, ST_BOTTOM + 1], height: 42, notes: 'Glass guard across the south end of the stairwell, 42″ high.' },
    ],
    stairLabel: { text: 'DN ↓', at: [173, 80] },
  },
};

export default building;
