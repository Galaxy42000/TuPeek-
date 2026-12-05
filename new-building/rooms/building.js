// ============================================================================
//  NEW BUILDING — every number in this file is in INCHES.
//  Source: ⚠ none yet. STARTER EXAMPLE: a simple 10′ × 10′ house with 10′ walls and a
//  peaked (gable) roof, its ridge running front to back down the middle, so the front
//  is a square with a triangle on top. To be replaced by the official blueprint.
//
//  Anything marked ⚠ is not written on the plan: it was scaled off the drawing
//  or a photo, or assumed, and should be measured.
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
//  • Walls are boxes: x0–x1 by z0–z1. `inside` names the side the (main) room is on,
//    which is the face that gets the window/door trim.
//  • A door's or window's `at` is its distance from the wall's north end (walls
//    running north–south) or west end (walls running east–west).
//
//  Everything else the viewer can build (beams, vaults, sloped ceilings, decks,
//  plumbing, wiring, fixtures, surroundings) is optional; see README.md for the list
//  and ../rooms/house.js (the TuPeek house) for worked examples of each.
// ============================================================================

const SIZE = 120; // 10′-0″ square, outside face to outside face
const HEIGHT = 120; // 10′-0″ walls, floor to ceiling
const EXT = 6; // ⚠ exterior wall thickness (2×6 framing + finishes)
const PITCH = 6 / 12; // ⚠ roof pitch, assumed

const building = {
  id: 'building',
  kind: 'house', // built by js/houseBuilder.js
  name: 'Whole building',
  height: HEIGHT,
  front: 'south', // plan side the front of the building faces (the Front and Side views look at it)

  // ground level outside, relative to the floor inside. Below about -1 a stone skirt is
  // drawn from the ground up to the floor.
  grade: -12, // ⚠ assumed

  // colours the viewer draws with (textures are generated from these)
  palette: {
    walls: '#ebe8e1',
    ceiling: '#f6f5f1',
    trim: '#f8f7f3',
    doors: '#f8f7f3',
    floor: '#b89466', // wood tone
    floorPlankWidth: 5,
    floorBoards: 'east-west', // plan direction the boards run: 'east-west' | 'north-south'
    tileFloor: '#a7a8a6',
    cabinets: '#f1efe9',
    island: '#f1efe9',
    cabinetGrain: false,
    counter: '#e9e7e2',
    backsplash: '#f3f3f1',
    grout: '#d2cfc7',
    hardware: '#2a2a2a',
    stoolSeat: '#cfc9bf',
    stoolLegs: '#8a8a8a',
    pendant: '#8a8a8a',
    ground: '#d3d8cf',
    siding: '#8a96a3',
    stone: '#8c8f93',
    shingles: '#45474b',
  },
  style: {
    doorStyle: 'shaker', // cabinet doors: 'shaker' | 'slab'
    handle: 'bar', // 'bar' | 'knob'
    baseboard: true,
  },

  // Default materials by kind of surface (keys from rooms/materials.js).
  surfaces: {
    floor: ['floorTbd'],
    walls: ['drywall'],
    ceiling: ['drywallCeiling'],
    windows: ['windowTbd'],
    doors: ['doorTbd'],
    siding: ['sidingTbd'],
    roof: ['roofTbd'],
    stone: ['foundationTbd'],
  },

  // Floor/ceiling outline: one or more [x0, z0, x1, z1] rectangles (outside faces).
  footprint: [
    [0, 0, SIZE, SIZE],
  ],

  // type: 'window' | 'door' | 'opening'
  // door: 'swing' | 'pocket' | 'bypass' | 'slider' | 'bifold';  hinge = which jamb the hinges are on (plan direction)
  walls: [
    // ---- exterior ----
    { id: 'North wall', exterior: true, inside: 'south', x0: 0, z0: 0, x1: SIZE, z1: EXT, notes: 'Back wall: a gable end.' },
    { id: 'South wall', exterior: true, inside: 'north', x0: 0, z0: SIZE - EXT, x1: SIZE, z1: SIZE, notes: 'Front wall: a gable end.',
      openings: [
        { id: 'ENTRY', type: 'door', door: 'swing', hinge: 'west', at: (SIZE - 36) / 2, width: 36, height: 80, notes: 'Front door, centred. ⚠ Starter example.' },
      ] },
    { id: 'West wall', exterior: true, inside: 'east', x0: 0, z0: EXT, x1: EXT, z1: SIZE - EXT,
      openings: [
        { id: 'W1', type: 'window', at: (SIZE - 2 * EXT - 30) / 2, width: 30, bottom: 36, height: 40, notes: 'Centred. ⚠ Starter example.' },
      ] },
    { id: 'East wall', exterior: true, inside: 'west', x0: SIZE - EXT, z0: EXT, x1: SIZE, z1: SIZE - EXT,
      openings: [
        { id: 'W2', type: 'window', at: (SIZE - 2 * EXT - 30) / 2, width: 30, bottom: 36, height: 40, notes: 'Centred. ⚠ Starter example.' },
      ] },

    // ---- interior ----
  ],

  // Rooms: inside faces of their walls. Labels show their size. Each room also gets its
  // own entry in the room menu unless it has menu: false; `views` sets its camera
  // presets; `with` lists rooms with no wall between them that its view also shows;
  // floor: 'tile' gives it the tile floor.
  rooms: [
    { name: 'Room', x0: EXT, z0: EXT, x1: SIZE - EXT, z1: SIZE - EXT, notes: '⚠ Starter example.' },
  ],

  // Roof (see js/roofBuilder.js): a gable roof over the outside faces of the walls.
  roof: {
    x0: 0, z0: 0, x1: SIZE, z1: SIZE,
    ridge: 'z', // runs north–south (front to back), so the gables face the front and back
    plate: HEIGHT + 5, // roof surface over the outside face of the side walls (rafters on the top plates)
    pitch: PITCH,
    overhang: 12, rake: 6, fascia: 6, // ⚠ assumed
    corners: [[0, 0, -1, -1], [SIZE, 0, 1, -1], [SIZE, SIZE, 1, 1], [0, SIZE, -1, 1]],
    notes: `Gable roof, ${PITCH * 12}-in-12 pitch, ridge down the middle from front to back. ⚠ Starter example.`,
  },

  // Dimension lines on the ground outside the walls, as written on the plan.
  dimensions: [
    { from: [0, SIZE + 30], to: [SIZE, SIZE + 30], text: '10′-0″', notes: 'Width, outside faces.' },
    { from: [SIZE + 30, 0], to: [SIZE + 30, SIZE], text: '10′-0″', notes: 'Depth, outside faces.' },
  ],

  fixtures: [],
  beams: [],
  vaults: [],
  ceilings: [],
  slopes: [],
  plumbing: [],
  decks: [],
};

export default building;
