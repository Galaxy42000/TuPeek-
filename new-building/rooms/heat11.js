// Version 11: the heating, cooling and hot water layout. See heatShared.js for the system.
import { groundAt } from './grading.js';
import { W, D, FLOOR2 } from './crawlShared.js';
import { GAS, WATER, SOFFIT, NOTES, duct, trunk, line, unit, plenum, register, outdoorUnit, propane, cover, installHeat, hallSupports } from './heatShared.js';

const F2 = FLOOR2, SY = F2 + SOFFIT.bottom, DY = F2 + SOFFIT.duct, DUCT = -12.7;
export function heat11(v, { roofAt, coverColor, out = 0 }) { // out: how far the walls' outside face stands out from the block
  const G = v.grade, GH = groundAt(v, 176, -out - 14), LOW = -16.9; // (LOW: a 7″ duct passing under the kitchen's drain)
  const parts = [
    // ---------- first floor ----------
    unit('Air handler 1', [184, -18.5, 26, 220, -8.5, 54], `${NOTES.ahCrawl} 18,000 BTU/h size, about 565 cfm. No drain crosses the space between it and the door.`, { label: 'Air handler 1 (crawl space)', labelAt: [202, -24, 40] }),
    plenum('Return plenum 1', 'return', [[187, -18.5, 9.3, 217, -1.5, 22], [186, -18.5, 22, 218, -8.5, 26]], 'From the floor grille under the high end of the stair straight down into the air handler. One joist is cut and headered off for it.'),
    plenum('Supply plenum 1', 'supply', [[184, -18, 54, 220, -8.8, 72]], 'A small damper here also gives the crawl space about 20 cfm, which keeps it dry and the pipes from freezing.'),
    trunk('Trunk east', [[220, -16.7, 58, 380, -8.7, 70]], '12″ × 8″, about 460 cfm, along the north side of beam A.'),
    duct('Branch to primary bedroom', [[184, DUCT, 63.2], [125, -15.2, 63.2], [112, -15.2, 63.2], [112, -15.2, 96], [50, -15.2, 96], [50, -15.2, 224], [50, -1, 224]], 6, 'Under bath 1\'s main and round the floor hatch to the register under window S1.'),
    duct('Branch to closet', [[84, -15.2, 96], [84, -15.2, 90], [84, -1, 90]], 4, 'Off the bedroom duct.'),
    duct('Branch to bath 1', [[184, DUCT, 56.6], [149, DUCT, 56.6], [149, DUCT, 50], [149, -1, 50]], 5, ''),
    duct('Branch to living and dining', [[258, DUCT, 66], [258, DUCT, 192], [258, -19.8, 203], [258, -19.8, 224], [258, -1, 224]], 7, 'Dips under the kitchen drain to the register beside the sliding door.'),
    duct('Branch to north window', [[370, DUCT, 60], [370, DUCT, 13], [370, -1, 13]], 7, 'To the register under window N2.'),
    duct('Branch to kitchen (east)', [[380, DUCT, 60], [453, DUCT, 60], [453, DUCT, 76.6], [453, -1, 76.6]], 7, 'Up into the toe space of the kitchen run.'),
    duct('Branch to kitchen (south)', [[380, DUCT, 67.6], [388, DUCT, 67.6], [388, DUCT, 192], [388, LOW, 203], [388, LOW, 224], [402, LOW, 224], [402, -1, 224]], 7, 'Dips under the kitchen drain to the register under window S3.'),
    // ---------- second floor ----------
    unit('Air handler 2', [130, SY + 1.5, 196, 158, SY + 10.5, 221], `${NOTES.ahHall} The smallest size made (6,000–9,000 BTU/h), about 220 cfm.`, { label: 'Air handler 2 (over the hall)', labelAt: [144, SY + 18, 208] }),
    plenum('Return plenum 2', 'return', [[130, SY + 1, 221, 158, SY + 10.5, 233]], 'From the grille in the underside of the soffit. The bedrooms\' air comes back through a 1″ gap under each door, or a transfer grille.'),
    plenum('Supply plenum 2', 'supply', [[132, SY + 1.5, 188, 156, SY + 10.5, 196]], ''),
    trunk('Hall trunk', [[138, DY - 4, 60, 150, DY + 4, 188]], '12″ × 8″ inside the soffit.'),
    trunk('Hall takeoffs', [[118, DY - 3, 78, 138, DY + 3, 92], [118, DY - 3, 148, 138, DY + 3, 162], [150, DY - 3, 108, 169.5, DY + 3, 118], [150, DY - 3, 168, 169.5, DY + 3, 178]], 'Short boots through the walls to the high registers.'),
    // ---------- refrigerant and condensate ----------
    line('Line set 1', 'line', [[176, GH + 26, -out - 10], [176, -9.6, -out - 3], [176, -9.6, 11], [176, -14, 40], [184, -14, 40]], `${NOTES.outside} Straight through the wall to air handler 1.`),
    line('Line set 2', 'line', [[162, GH + 28, -out - 10], [162, GH + 28, -out - 1.6], [162, F2 - 7.2, -out - 1.6], [120.25, F2 - 7.2, -out - 1.6], [120.25, F2 - 7.2, 4], [120.25, F2 - 10.3, 14], [120.25, F2 - 10.3, 128], [120.25, F2 + 107.4, 128], [126, F2 + 107.4, 130], [126, F2 + 107.4, 208], [130, F2 + 105, 208]], `${NOTES.outside} Up the north wall in a cover, between two second-floor joists, up in the wall between the hall and bedroom 3 and along the soffit to air handler 2. No joist is cut.`),
    line('Condensate 1', 'condensate', [[184, -18.2, 48], [180.5, -18.4, 48], [180.5, -19, -out - 3]], 'Cooling season only: falls to the outside.'),
    line('Condensate 2', 'condensate', [[158, SY + 2.6, 219.5], [167.25, SY + 2.45, 219.5], [167.25, F2 + 43.9, 219.5], [167.25, F2 + 43.7, 231.5], [226, F2 + 43, 231.5], [226, F2 + 38, 229.8]], 'Cooling season only: down in the laundry\'s wall and along behind the washer, into the washer standpipe with an air gap. Gravity all the way, no pump.'),
    // ---------- propane ----------
    line('Propane main', 'gas', [[631, G + 54, 222], [611, G + 54, 222], [611, G - 18, 222], [611, G - 18, 132], [W + out + 2.3, G - 18, 132], [W + out + 2.3, -9.6, 132], [466, -9.6, 132], [466, -14, 132], [440, -14, 132], [440, GAS, 132], [229, GAS, 132], [229, GAS, 226.4], [226.2, GAS, 226.4], [226.2, F2 + 1.5, 226.4], [244.6, F2 + 1.5, 226.4], [244.6, F2 + 1.5, 164], [244.6, F2 + 48.5, 164]], 'From the regulator on the tanks, 18″ below ground to a riser at the house, in through the wall just above the ground, then up the plumbing chase to the water heater. ⚠ Sized by the gas fitter; bonded; a shut-off at each appliance.'),
    line('Propane to stove', 'gas', [[372, GAS, 132], [372, GAS, 222], [372, 6, 222]], 'Under the joists, over the drain, to the stove.'),
    // ---------- hot water ----------
    line('Cold water', 'cold', [[286, -23, 226.9], [286, WATER, 226.9], [286, WATER, 184], [282, WATER, 184]], 'From the existing service to the manifold.'),
    { id: 'Water manifold', type: 'Hot and cold PEX manifold', kind: 'unit', color: '#5b6b78', boxes: [[266, -12.5, 178, 282, WATER + 0.5, 190]], notes: 'A ½″ line with its own shut-off runs from here to each fixture (not drawn).' },
    line('Cold water to heater', 'cold', [[266, WATER, 187.5], [226.2, WATER, 187.5], [226.2, WATER, 228.6], [226.2, F2 + 3.4, 228.6], [226.2, F2 + 3.4, 226.4], [244.6, F2 + 3.4, 226.4], [244.6, F2 + 3.4, 169.5], [244.6, F2 + 48.5, 169.5]], 'Up the plumbing chase beside the stack.'),
    line('Hot water from heater', 'hot', [[244.6, F2 + 48.5, 175], [244.6, F2 + 5.3, 175], [244.6, F2 + 5.3, 226.4], [226.2, F2 + 5.3, 226.4], [226.2, F2 + 5.3, 230.8], [226.2, WATER, 230.8], [222, WATER, 230.8], [222, WATER, 180.5], [266, WATER, 180.5]], 'Insulated, back down to the manifold.'),
    line('Water heater vent', 'flue', [[240.5, F2 + 74, 169.25], [240.5, roofAt(169.25) + 14, 169.25]], 'Concentric 3″ / 5″ vent straight up through the vaulted ceiling and the roof (the laundry has no free outside wall).'),
    line('Stove vent', 'flue', [[367, 22, 231], [367, 22, D + out + 4]], 'Out through the south wall beside the porch. ⚠ Shield it where it can be touched.', { d: 6 }),
    // ---------- warm floors ----------
    { id: 'Heat mat (bath 1)', kind: 'mat', boxes: [[134, 0.05, 56, 158, 0.35, 99]], notes: NOTES.mat },
    { id: 'Heat mat (bath 2)', kind: 'mat', boxes: [[172, F2 + 0.05, 87, 244, F2 + 0.35, 110]], notes: NOTES.mat },
    { id: 'Heat pump label', kind: 'unit', label: 'Heat pump', labelAt: [176, 22, -12] },
    { id: 'Tank label', kind: 'gas', label: 'Propane', labelAt: [505, 24, 132] },
    { id: 'Heater label', kind: 'hot', label: 'Water heater', labelAt: [240, F2 + 86, 169] },
    { id: 'Stove label', kind: 'gas', label: 'Backup stove', labelAt: [367, 36, 222] },
  ];
  const registers = [
    register('Primary bedroom', [45, 0, 222, 55, 0.3, 226], 60, { note: 'In the floor under window S1.' }),
    register('Closet', [82, 0, 86, 86, 0.3, 94], 20),
    register('Bath 1', [147, 0, 46, 151, 0.3, 54], 20),
    register('Sliding door', [252, 0, 222, 264, 0.3, 226], 115, { note: 'In the floor beside the sliding door.' }),
    register('North window', [364, 0, 11, 376, 0.3, 15], 115, { note: 'In the floor under window N2.' }),
    register('Kitchen', [449.3, 0.5, 70.6, 449.9, 3.5, 82.6], 115, { note: 'In the toe kick.' }),
    register('South window', [396, 0, 222, 408, 0.3, 226], 115, { note: 'In the floor under window S3.' }),
    register('First floor return', [187, 0, 9.5, 217, 0.3, 21.5], 565, { ret: true, note: '30″ × 12″ in the floor under the high end of the stair, strong enough to walk on; the filter lifts out.' }),
    register('Bedroom 2', [117.5, 99, 78, 118, 105, 92], 65, { up: true, note: 'High on the wall, over the door.' }),
    register('Bedroom 3', [117.5, 99, 148, 118, 105, 162], 65, { up: true, note: 'High on the wall, over the door.' }),
    register('Bath 2', [169.5, 99, 108, 170, 105, 118], 20, { up: true, note: 'Over the door.' }),
    register('Laundry', [169.5, 99, 168, 170, 105, 178], 30, { up: true, note: 'Over the door.' }),
    register('Hall', [138, 99, 59.5, 150, 105, 60], 40, { up: true }),
    register('Second floor return', [131, 95.7, 222.75, 157, 96, 232.5], 220, { up: true, ret: true, note: 'In the underside of the soffit; the filter lifts out.' }),
  ];
  const fixtures = [
    ...outdoorUnit(158, -out - 20, GH), ...propane(616, [190, 224], G),
    cover('Line set cover', [159.5, GH + 24, -out - 2.8, 164.5, F2 - 4.7, -out], coverColor),
    cover('Line set cover (upper)', [117.75, F2 - 9.7, -out - 2.8, 159.5, F2 - 4.7, -out], coverColor),
    { id: 'Backup stove', type: 'Direct-vent propane stove', kind: 'stove', x: 355, z: 214.5, width: 24, depth: 16, facing: 'north', height: 29, label: false, hvac: true, notes: NOTES.stove },
    { id: 'Stove vent cap', type: 'Direct-vent terminal', kind: 'box', x: 362, z: D + out, width: 10, depth: 5, height: 10, bottom: 17, color: '#26282a', label: false, hvac: true, notes: 'Beside the porch, more than 12″ from window S3 and the sliding door. ⚠ Shield it where it can be touched.' },
  ];
  const upper = [
    { id: 'Hall soffit', type: 'Dropped ceiling (ducts)', kind: 'soffit', x: 122.5, z: 60, width: 42.5, depth: 174, facing: 'south', bottom: SOFFIT.bottom, height: SOFFIT.height, label: false, hvac: 'ghost',
      lights: [[21, 26], [21, 76], [21, 126]], notes: 'Drywall ceiling over the hall, 8′-0″ above the floor, for the air handler and ducts, inside the insulated house. The hall keeps its high ceiling at the top of the stair. LED downlights in its underside, with a removable panel under the air handler.' },
    { id: 'Water heater', type: 'Tankless water heater, propane', kind: 'box', x: 235.5, z: 160, width: 10.5, depth: 18.5, height: 27, bottom: 48, color: '#eceae5', label: false, hvac: true, notes: `On the laundry's east wall. ${NOTES.tankless}` },
    { id: 'Water heater flue', type: 'Direct vent, 3″ / 5″', kind: 'box', x: 238, z: 166.75, width: 5, depth: 5, height: roofAt(169.25) + 14 - F2 - 75, bottom: 75, color: '#e6e5df', label: false, hvac: true, notes: 'From the water heater up through the ceiling and the roof.' },
  ];
  const hall = v.upper.rooms.find((r) => r.name === 'Hall');
  hall.lights = hall.lights.filter(([, z]) => z < 60);
  Object.assign(v.upper.fixtures.find((f) => f.id === 'Plumbing chase (laundry)'), { z: 225.5, depth: D - 6.5 - 225.5 });
  // what holds the soffit and air handler 2 up: a ledger on each side wall of the hall, with
  // joists between them (the last 11″, under the slope of the roof, needs none)
  const xw = 124, xe = 163.5;
  const near = hallSupports(parts, {
    along: 'z', from: xw, to: xe,
    joists: [60.75, 76, 92, 108, 124, 140, 156, 172, 188, 199, 218],
    furring: [61.5, 78, 94, 110, 126, 142, 158, 174, 194.5, 221.9, 233.25],
    rods: [[200.5, 129], [200.5, 159], [216.5, 129], [216.5, 159]],
    clips: [[199.75, 200.85, 129], [199.75, 200.85, 159], [216.15, 217.25, 129], [216.15, 217.25, 159]],
    straps: [[76.75, 138, 150], [124.75, 138, 150], [172.75, 138, 150]],
    ledgers: [[60, 223, 122.5, xw], [60, 223, xe, 165]], nailers: [[60, 234, 122.5, xw], [60, 218, xe, 165], [221, 234, xe, 165]],
  });
  near('Air handler 2', 'Air handler 2, about 60 lb', [144, F2 + 103, 208]);
  near('Soffit joists', '2×4 joists, wall to wall', [150, F2 + 114, 124]);
  near('Soffit ledger', '2×4 ledger on the wall studs, both sides', [122.5, F2 + 116, 92]);
  near('Hanger rods', 'Four ⅜″ rods', [159, F2 + 117, 200.5]);
  near('Duct straps', 'Duct straps every 4′', [150, F2 + 95, 173]);
  v.supportView = { pos: [290, 375, 262], target: [152, 214, 146] };
  installHeat(v, { parts, fixtures, upper, registers });
  return v;
}
