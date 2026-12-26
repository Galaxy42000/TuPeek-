// Version 12: heating and cooling by ductless mini-splits, hot water as version 9.
// Four wall heads on two outdoor units, one for each floor, so if one breaks down the other
// still keeps the house from freezing. No ducts and no equipment under the floor.
// Inches, plan directions; heights from the finished first floor. Drawn by js/hvacBuilder.js.
// ⚠ The first-floor heads are too small while the block walls are left uninsulated.
// Sizing: STRUCTURE.md, "Version 12: on the existing slab". ⚠ The installer sizes it with Manual J and S.
import { W, FLOOR2 } from './crawlShared.js';
import { NOTES, line, propane, cover } from './heatShared.js';

const F2 = FLOOR2, HEAD = { w: 32, h: 12, d: 9 };

export function heat12(v, { veneer, coverColor }) {
  const G = v.grade, zN = -veneer, xE = W + veneer, wallZ = 7.625, coverZ = [zN - 2.8, zN + 1.5];
  // a wall head: its back at plan z, blowing `facing`; y from the first floor
  const heads = [
    { room: 'Living and kitchen', size: '12,000', x: 252, y: 88, z: wallZ, facing: 'south', note: 'High on the north wall between window N2 and door D1, blowing down the length of the open room. It heats most of the first floor, and warm air rises from here up the open stair to the hall.' },
    { room: 'Bedroom 1', size: '6,000', x: 10, y: 88, z: wallZ, facing: 'south', note: 'High in the north-west corner, clear of the pillows.' },
    { room: 'Bedroom 2', size: '6,000', x: 290, y: 89, z: 150, facing: 'north', up: true, note: 'Over the door, blowing across toward the window.' },
    { room: 'Bedroom 3', size: '6,000', x: 352, y: 89, z: 150, facing: 'north', up: true, note: 'Over the door, blowing across toward the windows.' },
  ].map((h) => ({ ...h, id: `Mini-split (${h.room.toLowerCase()})`, Y: h.y + (h.up ? F2 : 0), z0: h.facing === 'south' ? h.z : h.z - HEAD.d,
    notes: `Ductless wall-mounted head, ${h.size} BTU/h class: heats and cools. ${h.note} Its own remote and thermostat; the washable filter pulls out from the front.${h.up ? '' : ' ⚠ Too small on the coldest days while the block walls have no insulation.'}` }));
  const box = (h) => [h.x, h.Y, h.z0, h.x + HEAD.w, h.Y + HEAD.h, h.z0 + HEAD.d];
  const headParts = heads.map((h) => ({ id: h.id, type: 'Ductless wall head', kind: 'unit', color: '#e4632c', boxes: [box(h)], notes: h.notes, label: h.room, labelAt: [h.x + 16, h.Y + 20, h.z0 + 4] }));
  // outdoor units on the north wall
  const A = { x: 108, z: zN - 18.5 }, B = { x: 392, z: zN - 18.5 }, yA = G + 26, LOW = 12;
  const outdoor = (n, { x, z }, rooms, size) => [
    { id: `Outdoor unit ${n} stand`, type: 'Equipment stand', kind: 'box', x: x + 1, z: z + 1, width: 35, depth: 11, height: 18, bottom: G, color: '#5a5f63', label: false, hvac: true, notes: 'Holds the outdoor unit 18″ above the ground, over the snow and its own defrost ice.' },
    { id: `Outdoor unit ${n}`, type: 'Mini-split outdoor unit, two-zone, cold-climate', kind: 'box', x, z, width: 37, depth: 13, height: 34, bottom: G + 18, color: '#e3e3df', grille: 'north', label: false, hvac: true,
      notes: `Runs ${rooms}. ${size} BTU/h class two-zone cold-climate heat pump. Choose a model that still gives most of its rated heat at 5 °F and can turn down low, because the bedrooms need little. Set close to the wall, inside the eave line. ⚠ Keep 3′ clear in front. Needs its own 240 V circuit with a disconnect in sight.` },
  ];
  const drip = 'Refrigerant lines in insulation, drawn as one with the head\'s drain, which falls all the way and drips at the ground in the cooling season. No pump.';
  const bay = (x) => [[x, 118.3, 152.2], [x, 116.8, zN - 1.6], [398, 116.2, zN - 1.6]];
  const parts = [
    ...headParts,
    line('Line set, living and kitchen', 'line', [[255, 90, 9], [255, 89, zN - 1.4], [255, LOW, zN - 1.4], [142, LOW - 1, zN - 1.4], [142, yA, zN - 1.4], [142, yA, zN - 6]], `${drip} Straight out behind the head and down the wall in a cover.`),
    line('Line set, bedroom 1', 'line', [[14.5, 90, 9], [14.5, 89, zN - 1.4], [14.5, LOW, zN - 1.4], [112, LOW - 1, zN - 1.4], [112, yA, zN - 1.4], [112, yA, zN - 6]], `${drip} Straight out behind the head and down the wall in a cover.`),
    line('Line set, bedroom 2', 'line', [[320, F2 + 91, 149], [324, F2 + 91, 152.2], ...bay(324), [398, G + 30, zN - 1.6], [398, G + 30, zN - 6]], `${drip} Beside the door inside the wall, then north between two joists over the kitchen and out. No joist is cut.`),
    line('Line set, bedroom 3', 'line', [[354, F2 + 93, 149], [354, F2 + 93, 152.2], [329, F2 + 92, 152.2], ...bay(329), [401, G + 30, zN - 1.6], [401, G + 30, zN - 6]], `${drip} West inside the wall over the door, then down into the same joist bay as bedroom 2's.`),
    // ---------- electric heat in the baths ----------
    { id: 'Heat mat (bath 1)', kind: 'mat', boxes: [[30, 0.05, 174, 100, 0.35, 203]], notes: `${NOTES.mat} Put ½″ of tile-backer foam under it, or the slab soaks up the warmth.` },
    { id: 'Heat mat (bath 2)', kind: 'mat', boxes: [[186, F2 + 0.05, 45, 214, F2 + 0.35, 147]], notes: NOTES.mat },
    { id: 'Bath 1 heater', type: 'Electric wall heater', kind: 'mat', boxes: [[104.5, 8, 158, 108, 24, 172]], label: 'Bath heater', labelAt: [106, 34, 165] },
    { id: 'Bath 2 heater', type: 'Electric wall heater', kind: 'mat', boxes: [[212.5, F2 + 8, 62, 216, F2 + 24, 76]], label: 'Bath heater', labelAt: [214, F2 + 34, 69] },
    // ---------- propane: water heater and backup stove ----------
    line('Propane main', 'gas', [[631, G + 54, 222], [611, G + 54, 222], [611, G - 18, 222], [xE + 2.4, G - 18, 222], [xE + 2.4, F2 + 9, 222], [472.4, F2 + 9, 222], [472.4, F2 + 9, 165], [472.4, F2 + 48.5, 165]], 'From the regulator on the tanks, 18″ below ground to the house, up the outside of the east wall beside the downspout and in at the laundry to the water heater. None of it is under the slab. ⚠ Sized by the gas fitter; bonded; a shut-off at each appliance.'),
    line('Propane to stove', 'gas', [[611, G - 18, 222], [611, G - 18, -52], [176.5, G - 18, -52], [176.5, G - 18, zN - 2.4], [176.5, 4, zN - 2.4], [176.5, 4, 14], [180, 4, 16]], 'A second branch, buried round the north side of the house and up through the wall beside the stove.'),
    // ---------- hot water ----------
    line('Water heater vent', 'flue', [[468, F2 + 74, 169.25], [468, F2 + 80, 169.25], [xE + 5, F2 + 80, 169.25]], 'Concentric 3″ / 5″ vent straight out through the east wall, more than 3′ from window U11.'),
    line('Stove vent', 'flue', [[191, 22, 10], [191, 22, zN - 4]], 'Out through the north wall, more than 12″ from window N2. ⚠ Shield it where it can be touched.', { d: 6 }),
    { id: 'Outdoor A label', kind: 'unit', label: 'Outdoor unit A', labelAt: [A.x + 18, 60, A.z] },
    { id: 'Outdoor B label', kind: 'unit', label: 'Outdoor unit B', labelAt: [B.x + 18, 60, B.z] },
    { id: 'Tank label', kind: 'gas', label: 'Propane', labelAt: [631, 62, 207] },
    { id: 'Heater label', kind: 'hot', label: 'Water heater', labelAt: [468, F2 + 86, 169] },
    { id: 'Stove label', kind: 'gas', label: 'Backup stove', labelAt: [191, 36, 18] },
  ];
  const headFixture = (h) => ({ id: h.id, type: `Ductless mini-split head, ${h.size} BTU/h`, kind: 'splitHead', x: h.x, z: h.z0, width: HEAD.w, depth: HEAD.d, height: HEAD.h, bottom: h.y, facing: h.facing, label: false, hvac: true, materials: ['miniSplit'], notes: h.notes });
  const wallHeater = (id, x, z) => ({ id, type: 'Electric wall heater', kind: 'box', x, z, width: 3.5, depth: 14, height: 16, bottom: 8, color: '#e9e8e4', label: false, hvac: true, notes: 'Small fan-forced electric heater, about 750 W, on a timer. The mini-splits do not reach a bath with its door shut.' });
  const cv = (id, b) => ({ ...cover(id, b, coverColor), notes: 'Painted metal cover over the insulated refrigerant lines and drains. The holes through the wall are sealed and flashed.' });
  const fixtures = [
    ...heads.filter((h) => !h.up).map(headFixture), wallHeater('Bath 1 heater', 104.5, 158),
    ...outdoor('A', A, 'the living room and kitchen head and bedroom 1\'s', '18,000'), ...outdoor('B', B, 'the heads in bedrooms 2 and 3', '18,000'),
    cv('Line cover (living)', [252.5, LOW + 2.5, coverZ[0], 257.5, 92, coverZ[1]]), cv('Line cover (bedroom 1)', [12, LOW + 2.5, coverZ[0], 17, 92, coverZ[1]]),
    cv('Line cover (along the wall)', [12, LOW - 3, coverZ[0], 257.5, LOW + 2.5, coverZ[1]]),
    cv('Line cover (bedrooms 2 and 3, across)', [321.5, 114, coverZ[0], 402.5, 120, coverZ[1]]), cv('Line cover (bedrooms 2 and 3, down)', [396, G + 26, coverZ[0], 402.5, 114, coverZ[1]]),
    ...propane(616, [190, 224], G).map((f) => ({ ...f, notes: 'One of two 120-gallon upright cylinders on a concrete pad, feeding the water heater and the backup stove, about 11′ from the house; a buried line runs to a riser at the wall. ⚠ The supplier confirms the place, and the size: with the mini-splits doing the heating, one may be enough.' })),
    { id: 'Backup stove', type: 'Direct-vent propane stove', kind: 'stove', x: 179, z: 10, width: 24, depth: 16, facing: 'south', height: 29, label: false, hvac: true, notes: NOTES.stove },
    { id: 'Stove vent cap', type: 'Direct-vent terminal', kind: 'box', x: 186, z: zN - 5, width: 10, depth: 6.5, height: 10, bottom: 17, color: '#26282a', label: false, hvac: true, notes: 'More than 12″ from window N2. ⚠ Shield it where it can be touched.' },
    { id: 'Water heater vent cap', type: 'Direct-vent terminal', kind: 'box', x: W, z: 166, width: 8, depth: 6.5, height: 6.5, bottom: F2 + 76.75, color: '#e6e5df', label: false, hvac: true, notes: 'For the tankless water heater, high on the east gable wall.' },
  ];
  const upper = [
    ...heads.filter((h) => h.up).map(headFixture), wallHeater('Bath 2 heater', 212.5, 62),
    { id: 'Water heater', type: 'Tankless water heater, propane', kind: 'box', x: 463, z: 160, width: 10.5, depth: 18.5, height: 27, bottom: 48, color: '#eceae5', label: false, hvac: true, notes: `On the laundry's east wall. ${NOTES.tankless.replace('in the crawl space', 'under the stair')}` },
  ];
  Object.assign(v.upper.fixtures.find((f) => f.id === 'Plumbing chase (laundry)'), { z: 224.5, depth: 9.5 }); // (as wide as its pipes)
  v.fixtures.push(...fixtures);
  v.upper.fixtures.push(...upper);
  v.hvac = parts;
  v.heatingView = { pos: [610, 330, -560], target: [250, 95, 110] }; // (from the north-east: the outdoor units and their lines are on the north wall)
  return v;
}
