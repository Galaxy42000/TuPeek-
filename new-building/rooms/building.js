// ============================================================================
//  NEW BUILDING — every number in this file is in INCHES.
//  Source: ⚠ none yet. This is a PLACEHOLDER shell (one room, four outside walls,
//  a door and a window) so the viewer has something to show. Replace it with the
//  floor plan.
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
//  Everything else the viewer can build (beams, vaults, sloped ceilings, roof, decks,
//  plumbing, wiring, fixtures, surroundings) is optional; see README.md for the list
//  and ../rooms/house.js (the TuPeek house) for worked examples of each.
// ============================================================================

const HEIGHT = 96; // ⚠ wall height (8′), assumed
const EXT = 6; // ⚠ exterior wall thickness (2×6 framing + finishes)
const INT = 4.5; // interior partition thickness (2×4 + drywall both sides)

const WIDTH = 384; // ⚠ placeholder: 32′-0″ outside, east–west
const LENGTH = 288; // ⚠ placeholder: 24′-0″ outside, north–south

const building = {
  id: 'building',
  kind: 'house', // built by js/houseBuilder.js
  name: 'Whole building',
  height: HEIGHT,

  // ground level outside, relative to the floor inside. Below about -1 a stone skirt is
  // drawn from the ground up to the floor (TuPeek's foundation look).
  grade: 0,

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
    siding: '#7a8591',
    stone: '#6e737c',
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
  },

  // Floor/ceiling outline: one or more [x0, z0, x1, z1] rectangles (outside faces).
  footprint: [
    [0, 0, WIDTH, LENGTH],
  ],

  // type: 'window' | 'door' | 'opening'
  // door: 'swing' | 'pocket' | 'bypass' | 'slider' | 'bifold';  hinge = which jamb the hinges are on (plan direction)
  walls: [
    // ---- exterior ----
    { id: 'North wall', exterior: true, inside: 'south', x0: 0, z0: 0, x1: WIDTH, z1: EXT,
      openings: [
        { id: 'W1', type: 'window', at: (WIDTH - 48) / 2, width: 48, bottom: 36, height: 48, notes: '⚠ Placeholder.' },
      ] },
    { id: 'South wall', exterior: true, inside: 'north', x0: 0, z0: LENGTH - EXT, x1: WIDTH, z1: LENGTH,
      openings: [
        { id: 'ENTRY', type: 'door', door: 'swing', hinge: 'west', at: (WIDTH - 36) / 2, width: 36, height: 80, notes: '⚠ Placeholder.' },
      ] },
    { id: 'West wall', exterior: true, inside: 'east', x0: 0, z0: EXT, x1: EXT, z1: LENGTH - EXT },
    { id: 'East wall', exterior: true, inside: 'west', x0: WIDTH - EXT, z0: EXT, x1: WIDTH, z1: LENGTH - EXT },

    // ---- interior ----
  ],

  // Rooms: inside faces of their walls. Labels show their size. Each room also gets its
  // own entry in the room menu unless it has menu: false; `views` sets its camera
  // presets; `with` lists rooms with no wall between them that its view also shows;
  // floor: 'tile' gives it the tile floor.
  rooms: [
    { name: 'Main room', x0: EXT, z0: EXT, x1: WIDTH - EXT, z1: LENGTH - EXT, notes: '⚠ Placeholder until the floor plan is in.' },
  ],

  // Dimension lines on the ground outside the walls, as written on the plan.
  dimensions: [
    { from: [0, -30], to: [WIDTH, -30], text: '32′-0″', estimate: true, notes: '⚠ Placeholder.' },
    { from: [-30, 0], to: [-30, LENGTH], text: '24′-0″', estimate: true, notes: '⚠ Placeholder.' },
  ],

  fixtures: [],
  beams: [],
  vaults: [],
  ceilings: [],
  slopes: [],
  plumbing: [],
  decks: [],
  // roof: not designed yet (see README.md: the roof builder still models TuPeek's roof)
};

export default building;
