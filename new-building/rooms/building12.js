import v11 from './building11.js';

// ============================================================================
//  3088 DELPS — VERSION 12. Version 11 (rooms/building11.js) with the kitchen and dining
//  end under a lower roof: instead of the two-storey great room, the east 15′ has its own
//  low gable roof (2½-in-12, ridge east–west in line with the main one) sitting on the
//  existing block, with a vaulted ceiling from about 10′ at the walls to 12′-0″ at the
//  peak. The two-storey part runs 25′ from the west end, its east gable wall on a beam
//  across the great room, with windows above the low roof. Upstairs the bedrooms are
//  23½″ wider than version 11's: the hall, the stair, bath 2 and the laundry all move east,
//  bath 2 and the laundry running to the gable wall; the top of the stair is open up to the
//  main roof, lit by a clerestory.
//  Inches, plan directions, as in building.js.
// ============================================================================

const v12 = structuredClone(v11);
v12.id = 'building-v12';
v12.name = '3088 Delps · Version 12';
v12.versionLabel = 'Version 12<br><small>Lower kitchen roof</small>';

const W = 480, D = 240.5, EXT = 7.625, EXTU = 6.5, P = 4.5;
const U = v12.upper, UP = U.floor;
const DX = 23.5; // the bedrooms grow this much; the hall, stair, bath 2 and laundry move east by it
// the stair (along the north wall, climbing west) moves east with the hall
const ST_TOP = v11.stairs[0].top + DX, ST_BOTTOM = v11.stairs[0].bottom + DX;
// the two-storey part ends here: the outside face of its east gable wall, far enough east
// for 6′-10″ of headroom where the stair passes under the beam that carries it
const STEP = 300;
const LOW_PITCH = 2.5 / 12, LOW_DEPTH = 12; // roof surface to the vaulted ceiling, measured straight down
const PEAK = 144; // 12′-0″ to the ceiling at the ridge
const RIDGE_Z = D / 2;
const LOW_PLATE = PEAK + LOW_DEPTH - LOW_PITCH * RIDGE_Z; // roof surface over the outside face of the block
const lowCeil = (z) => LOW_PLATE + LOW_PITCH * Math.min(z, D - z) - LOW_DEPTH;

// ---------- roofs ----------
v12.roof = { ...v12.roof, x1: STEP,
  notes: 'Main gable roof over the two-storey west part, 5-in-12, black standing-seam metal, cedar soffits; its east rake overhangs the low roof. ⚠ Overhangs and roofing assumed.' };
v12.lowRoof = {
  x0: STEP, z0: 0, x1: W, z1: D, ridge: 'x', pitch: LOW_PITCH, plate: LOW_PLATE,
  overhang: 18, rake: 12, rakeStart: 0, fascia: 8, depth: LOW_DEPTH,
  ceiling: { x0: STEP, z0: EXT, x1: W - EXT, z1: D - EXT },
  // the beam under the two-storey wall: kept up at 9′-6″ over the stair (6′-10″ of headroom
  // where it passes under), flush with the 9′-0″ ceiling beside it
  stepBottom: [{ to: EXT + 42, y: 114 }, { y: 108 }],
  notes: `Low gable roof over the kitchen and dining end, 2½-in-12, ridge east–west in line with the main ridge, black standing-seam metal (rated for low slopes, mechanically seamed), on 2×10 rafters bearing on the existing block; vaulted ceiling under it, ${(lowCeil(EXT) / 12).toFixed(1)}′ at the walls to 12′-0″ at the peak. It dies into the two-storey part's east wall with step flashing. ⚠ To be engineered: rafters, the ridge beam and the beam under the two-storey wall.`,
};

// ---------- first floor: the great room under the low roof ----------
const gr = v12.rooms.find((r) => r.name === 'Great room');
gr.lights = [...gr.lights, [276, 100], [276, 196], [340, 196], [424, 40], [424, 200]];
gr.notes = 'Kitchen, dining and living as one open space. The living area is under the second floor (9′-0″ ceiling) by the entry; the dining area and the kitchen are under the low roof, with a vaulted ceiling rising to 12′-0″ at the peak. The stair climbs west along the north wall, its top open up to the main roof and lit by a clerestory above the low roof.';
gr.views = { eye: { pos: [190, 62, 205], target: [470, 96, 100] } };
const fx = (id) => v12.fixtures.find((f) => f.id === id);
Object.assign(v12.stairs[0], { top: ST_TOP, bottom: ST_BOTTOM,
  notes: 'Along the north wall of the great room, climbing west from beside the kitchen to the hall upstairs: open risers, white oak treads, black steel stringers and handrail on the open side, LED strip under each tread. Its top is open up to the main roof.' });
fx('Island pendants').ceiling = 140;
Object.assign(fx('Dining pendant'), { x: 264, width: 34, ceiling: 108 }); // (the table is under the second floor now)
// the canopies' tie rods meet the block below the low roof's eaves
fx('Awning').rodTop = 118;
fx('Awning (north)').rodTop = 118;
fx('Island').notes = '8′-0″ × 3′-6″, 3′-6″ clear of the run: induction cooktop with a downdraft vent, stools on the west side.';

// ---------- second floor: the two-storey part ends at STEP ----------
// Version 11's upstairs with everything east of the bedrooms moved DX east: the bedrooms
// take the extra width; bath 2 and the laundry run east to the gable wall (EAST_IN, its
// inside face); the only opening left is over the top of the stair.
const EAST_IN = STEP - EXTU, ST_Z1 = v12.stairs[0].z1;
const UB = 118 + DX, HALL_E = 165 + DX, BATH2_S = 140;
U.footprint = [[0.5, 0.5, ST_TOP, D - 0.5], [ST_TOP, ST_Z1, STEP, D - 0.5]];
U.floorFraming = { ...U.floorFraming, x1: EAST_IN };
U.floorHoles = [
  // over the top of the stair, from the hall to the gable wall: a drop on its west and south
  // sides only; on the east the beam under the gable wall stays up (see lowRoof.stepBottom)
  { x0: ST_TOP, z0: EXTU, x1: STEP, z1: ST_Z1, sides: ['west', 'south'] },
];
U.roofCeilings = [{ x0: 0, z0: 0, x1: STEP, z1: D, id: 'Vaulted ceiling', materials: ['drywallCeiling'] }];
U.skylights = [[62, 30, 86, 70], [62, 170, 86, 210], [232, 62, 256, 102]]; // bedrooms 2 and 3, bath 2
U.stairLabel = { text: 'DN →', at: [ST_TOP + 16, 28] };
const uw = (id) => U.walls.find((w) => w.id === id);
const move = (id, o) => Object.assign(uw(id), o);
uw('North wall (2nd floor)').openings = [
  { id: 'U1', type: 'window', at: 152, width: 30, bottom: 36, height: 48, notes: 'Hall, at the top of the stair.' },
  { id: 'U2', type: 'window', at: 214, width: 40, bottom: 30, height: 60, notes: 'Over the stair.' },
];
uw('South wall (2nd floor)').openings = [
  { id: 'U5', type: 'window', at: 152, width: 30, bottom: 36, height: 48, notes: 'Hall, south end.' },
  { id: 'U6', type: 'window', at: 216, width: 30, bottom: 48, height: 36, notes: 'Laundry, over the washer and dryer.' },
  { id: 'U13', type: 'window', at: 262, width: 30, bottom: 48, height: 36, notes: 'Laundry, over the utility sink.' },
];
for (const id of ['North wall (2nd floor)', 'South wall (2nd floor)']) uw(id).x1 = STEP;
move('Bedrooms east wall (2nd floor)', { x0: UB, x1: UB + P });
move('Bedroom 2 | 3 wall', { x1: UB });
move('Hall east wall (2nd floor)', { x0: HALL_E, x1: HALL_E + P });
move('Stairwell south wall (2nd floor)', { x0: HALL_E, x1: EAST_IN });
move('Bath 2 | laundry wall', { x0: HALL_E + P, x1: EAST_IN });
U.walls = U.walls.filter((w) => w.id !== 'Great room wall (2nd floor)');
move('East wall (2nd floor)', {
  x0: EAST_IN, x1: STEP,
  notes: 'The two-storey part\'s east gable wall, the east wall of bath 2 and the laundry: below it the great room runs on under a beam spanning north–south on the block walls; the low roof dies into its east face with step flashing. ⚠ Beam to be engineered.',
  openings: [
    { id: 'U11', type: 'window', at: 12 - EXTU, width: 34, bottom: 42, height: 48, notes: 'Clerestory over the low roof, lighting the top of the stair.' },
    { id: 'U12', type: 'window', at: 76 - EXTU, width: 36, bottom: 48, height: 36, notes: 'Bath 2: over the low roof, obscure glass.' },
    { id: 'U14', type: 'window', at: 170 - EXTU, width: 36, bottom: 42, height: 48, notes: 'Laundry: over the low roof.' },
  ],
});
const ur = (name) => U.rooms.find((r) => r.name === name);
Object.assign(ur('Bedroom 2'), { x1: UB, notes: 'Vaulted ceiling with a skylight, window U9 to the west (egress), wardrobe; pocket door from the hall. 11′-3″ × 9′-3½″ (23½″ wider than version 11).' });
Object.assign(ur('Bedroom 3'), { x1: UB, notes: 'Vaulted ceiling with a skylight, window U10 to the west (egress), wardrobe; pocket door from the hall. 11′-3″ × 9′-3½″ (23½″ wider than version 11).' });
Object.assign(ur('Hall'), { x0: UB + P, x1: HALL_E, lights: [[167, 30], [167, 90], [167, 150], [167, 210]] });
Object.assign(ur('Bath 2'), { x0: HALL_E + P, x1: EAST_IN, lights: [[215, 80], [265, 115]],
  notes: 'Tub with a shower along the north wall, toilet on the east wall under window U12, vanity with an LED mirror; a skylight; pocket door from the hall. Runs east to the gable wall.' });
Object.assign(ur('Laundry'), { x0: HALL_E + P, x1: EAST_IN, lights: [[225, 190], [270, 190]],
  notes: 'Washer and dryer under a folding counter (window U6 over them), a utility sink under window U13, window U14 to the east; pocket door from the hall. Runs east to the gable wall.' });
U.rooms = U.rooms.filter((r) => r.name !== 'Great room (open above)');
U.rooms.push({ name: 'Opening over the stair', x0: ST_TOP, z0: EXTU, x1: EAST_IN, z1: ST_Z1, label: false, menu: false, lights: [[250, 28]] });
const uf = (id) => U.fixtures.find((f) => f.id === id);
// the bedrooms' furniture, centred a little in the wider rooms
for (const id of ['Bed (BR2)', 'Bed (BR3)']) uf(id).x += 12;
for (const f of U.fixtures) if (/^Nightstand BR[23]/.test(f.id)) f.x += 12;
Object.assign(uf('Tub (bath 2)'), { x: EAST_IN - 60 });
Object.assign(uf('Toilet (bath 2)'), { x: EAST_IN - 28, z: 92 });
Object.assign(uf('Vanity (bath 2)'), { x: HALL_E + P + 8 });
Object.assign(uf('Washer & dryer'), { x: HALL_E + P + 14 });
U.fixtures.push({ id: 'Utility sink (laundry)', type: 'Utility sink in a base cabinet', kind: 'kitchenRun', x: EAST_IN - 30, z: D - EXTU - 25.5, width: 30, depth: 25.5, facing: 'north', label: false,
  parts: [{ kind: 'sink', width: 30 }], notes: 'Utility sink beside the washer and dryer, under window U13.' });

export default v12;
