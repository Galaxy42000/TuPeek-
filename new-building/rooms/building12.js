import v11 from './building11.js';

// ============================================================================
//  3088 DELPS — VERSION 12. Version 11 (rooms/building11.js) with the kitchen and dining
//  end under a lower roof: instead of the two-storey great room, the east 17′ has its own
//  low gable roof (2½-in-12, ridge east–west in line with the main one) sitting on the
//  existing block, with a vaulted ceiling from about 10′ at the walls to 12′-0″ at the
//  peak. The two-storey part ends just past the stair: its east gable wall stands on a
//  beam across the great room, with two clerestory windows above the low roof lighting the
//  top of the stair. Everything else is as version 11.
//  Inches, plan directions, as in building.js.
// ============================================================================

const v12 = structuredClone(v11);
v12.id = 'building-v12';
v12.name = '3088 Delps · Version 12';
v12.versionLabel = 'Version 12<br><small>Lower kitchen roof</small>';

const W = 480, D = 240.5, EXT = 7.625, EXTU = 6.5, P = 4.5;
const U = v12.upper, UP = U.floor;
const VOID = 250.5; // the second floor's east edge (as version 11)
// the two-storey part ends here: the outside face of its east gable wall, far enough east
// for headroom over the stair under the low roof
const STEP = 276;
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
  stepBottom: 120, // the beam under the two-storey wall, at the top of the block
  notes: `Low gable roof over the kitchen and dining end, 2½-in-12, ridge east–west in line with the main ridge, black standing-seam metal (rated for low slopes, mechanically seamed), on 2×10 rafters bearing on the existing block; vaulted ceiling under it, ${(lowCeil(EXT) / 12).toFixed(1)}′ at the walls to 12′-0″ at the peak. It dies into the two-storey part's east wall with step flashing. ⚠ To be engineered: rafters, the ridge beam and the beam under the two-storey wall.`,
};

// ---------- first floor: the great room under the low roof ----------
const gr = v12.rooms.find((r) => r.name === 'Great room');
gr.lights = [...gr.lights, [300, 100], [300, 196], [356, 196], [424, 40], [424, 200]];
gr.notes = 'Kitchen, dining and living as one open space. The living area is under the second floor (9′-0″ ceiling) by the entry; the dining area and the kitchen are under the low roof, with a vaulted ceiling rising to 12′-0″ at the peak. Between them, over the top of the stair, a tall slot open to the main roof, lit by two clerestory windows above the low roof. The stair climbs along the north wall.';
gr.views = { eye: { pos: [190, 62, 205], target: [470, 96, 100] } };
const fx = (id) => v12.fixtures.find((f) => f.id === id);
fx('Island pendants').ceiling = 140;
fx('Dining pendant').ceiling = lowCeil(135);
// the canopies' tie rods meet the block below the low roof's eaves
fx('Awning').rodTop = 118;
fx('Awning (north)').rodTop = 118;
fx('Island').notes = '8′-0″ × 3′-6″, 3′-6″ clear of the run: induction cooktop with a downdraft vent, stools on the west side.';

// ---------- second floor: the two-storey part ends at STEP ----------
U.floorHoles = [
  { x0: v12.stairs[0].top, z0: EXTU, x1: VOID, z1: v12.stairs[0].z1, sides: ['west', 'south'] }, // over the top of the stair
  // the slot between the rooms and the east gable wall, open to below: no drop beside the
  // stair opening, nor on its east side, where the beam under the gable wall is kept up at
  // the top of the block (10′-0″), so the stair passing under it has about 7′-4″ of headroom
  { x0: VOID, z0: EXTU, x1: STEP, z1: v12.stairs[0].z1, sides: [] },
  { x0: VOID, z0: v12.stairs[0].z1, x1: STEP, z1: D - EXTU, sides: ['west'] },
];
U.roofCeilings = [{ x0: 0, z0: 0, x1: STEP, z1: D, id: 'Vaulted ceiling', materials: ['drywallCeiling'] }];
const uw = (id) => U.walls.find((w) => w.id === id);
for (const id of ['North wall (2nd floor)', 'South wall (2nd floor)']) {
  const w = uw(id);
  w.x1 = STEP;
  w.openings = w.openings.filter((o) => o.at + o.width < STEP - 12);
}
Object.assign(uw('East wall (2nd floor)'), {
  x0: STEP - EXTU, x1: STEP,
  notes: 'The two-storey part\'s east gable wall: below it the great room runs on under a beam spanning north–south on the block walls; the low roof dies into its east face with step flashing. ⚠ Beam to be engineered.',
  openings: [
    { id: 'U11', type: 'window', at: 40 - EXTU, width: 60, bottom: 42, height: 48, notes: 'Clerestory over the low roof, lighting the top of the stair.' },
    { id: 'U12', type: 'window', at: 140 - EXTU, width: 60, bottom: 42, height: 48, notes: 'Clerestory over the low roof.' },
  ],
});
U.rooms = U.rooms.filter((r) => r.name !== 'Great room (open above)');
U.rooms.push({ name: 'Slot over the stair', x0: VOID, z0: EXTU, x1: STEP - EXTU, z1: D - EXTU, label: false, menu: false, lights: [[262, 60], [262, 180]] });

export default v12;
