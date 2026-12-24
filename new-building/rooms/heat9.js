// Versions 9 and 10: the heating, cooling and hot water layout (one plan, two houses).
// See heatShared.js for the system and the units.
import { groundAt } from './grading.js';
import { EXT, W, D, FLOOR2 } from './crawlShared.js';
import { DUCT, GAS, WATER, SOFFIT, NOTES, duct, trunk, line, unit, plenum, register, outdoorUnit, propane, cover, installHeat, hallSupports } from './heatShared.js';

const F2 = FLOOR2, SY = F2 + SOFFIT.bottom, DY = F2 + SOFFIT.duct;
export function heat9(v, { veneer, coverColor }) {
  const G = v.grade, zN = -veneer, xE = W + veneer, GH = groundAt(v, 404, zN - 14); // the outside faces the equipment stands against
  const parts = [
    // ---------- first floor: the air handler in the crawl space ----------
    unit('Air handler 1', [271, -18.5, 26, 307, -8.5, 54], `${NOTES.ahCrawl} 12,000 BTU/h size, about 420 cfm. The bath 2 drain is about 8′ west of it, and no drain crosses the space between it and the door.`, { label: 'Air handler 1 (crawl space)', labelAt: [289, -24, 40] }),
    plenum('Return plenum 1', 'return', [[274, -18.5, 9.3, 304, -1.5, 22], [273, -18.5, 22, 305, -8.5, 26]], 'From the floor grille behind the sofa straight down into the air handler. One joist is cut and headered off for it.'),
    plenum('Supply plenum 1', 'supply', [[271, -18, 54, 307, -8.8, 72]], 'A small damper here also gives the crawl space about 20 cfm, which keeps it dry and the pipes from freezing.'),
    trunk('Trunk west', [[210, -16.7, 59, 271, -8.7, 67]], '8″ × 8″, about 190 cfm, along the north side of beam A.'),
    trunk('Trunk east', [[307, -16.7, 58, 400, -8.7, 68]], '10″ × 8″, about 235 cfm, along the north side of beam A.'),
    duct('Branch to living', [[217, DUCT, 60], [217, DUCT, 12.6], [217, -1, 12.6]], 6, 'To the floor register under window N2.'),
    duct('Branch to bedroom 1', [[210, DUCT, 60], [182, -16.4, 55], [12.7, -16.4, 55], [12.7, -16.4, 72], [12.7, -1, 72]], 6, 'Dips under bath 2\'s drain, then west to the floor register under window W1.'),
    duct('Branch to bath 1', [[210, DUCT, 66], [182, -16.4, 66.5], [103, -16.4, 66.5], [103, -16.4, 167], [103, -1, 167]], 5, 'Dips under bath 2\'s drain, then south to bath 1.'),
    duct('Branch to kitchen (north)', [[400, DUCT, 60], [454, DUCT, 60], [454, DUCT, 75], [454, -1, 75]], 6, 'Up into the toe space of the east counter.'),
    duct('Branch to kitchen (south)', [[400, DUCT, 66.2], [430, DUCT, 66.2], [430, DUCT, 165], [454, DUCT, 165], [454, -1, 165]], 6, 'Up into the toe space of the east counter, clear of the sink drain.'),
    duct('Branch to dining', [[345, DUCT, 66], [345, DUCT, 214], [345, -1, 214]], 6, 'To the floor register between the stair and door D4.'),
    // ---------- second floor: the air handler over the hall ----------
    unit('Air handler 2', [170, SY + 1.5, 158, 195, SY + 10.5, 186], `${NOTES.ahHall} 9,000 BTU/h size, about 300 cfm.`, { label: 'Air handler 2 (over the hall)', labelAt: [182, SY + 18, 172] }),
    plenum('Return plenum 2', 'return', [[157.5, SY + 1, 158, 170, SY + 10.5, 186]], 'From the grille in the underside of the soffit. The bedrooms\' air comes back through a 1″ gap under each door, or a transfer grille.'),
    plenum('Supply plenum 2', 'supply', [[195, SY + 1.5, 160, 203, SY + 10.5, 184]], ''),
    trunk('Hall trunk', [[203, DY - 4, 165, 330, DY + 4, 177], [330, DY - 4, 167, 396, DY + 4, 175]], '12″ × 8″, then 8″ × 8″ past bedroom 2, inside the soffit.'),
    trunk('Hall takeoffs', [[205, DY - 3, 150, 213, DY + 3, 165], [296, DY - 3, 150, 316, DY + 3, 165], [354, DY - 3, 150, 382, DY + 3, 167], [298, SY, 179, 318, DY + 3, 187], [298, DY - 3, 177, 318, DY + 3, 179], [396, DY - 3, 166, 400.5, DY + 3, 176]], 'Short boots through the walls to the high registers.'),
    // ---------- refrigerant and condensate ----------
    line('Line set 1', 'line', [[404, GH + 26, zN - 10], [404, -9.6, zN - 3], [404, -9.6, 11], [404, -14, 14], [316, -14, 14], [316, -14, 40], [307, -14, 40]], `${NOTES.outside} Through the wall under the kitchen and along the crawl space to air handler 1.`),
    line('Line set 2', 'line', [[398, GH + 28, zN - 10], [398, GH + 28, zN - 1.6], [398, F2 - 7.2, zN - 1.6], [398, F2 - 7.2, 194], [398, F2 + 99.2, 194], [398, F2 + 99.2, 187.1], [392, F2 + 99.2, 187.1], [389, F2 + 107.4, 187.1], [193.5, F2 + 107.4, 187.1], [193.5, F2 + 105, 186]], `${NOTES.outside} Up the north wall in a cover, between two second-floor joists over the kitchen, up in the laundry's west wall and along the soffit to air handler 2. No joist is cut.`),
    line('Condensate 1', 'condensate', [[271, -18.2, 44], [267, -18.4, 44], [267, -19, zN - 3]], 'Cooling season only: falls to the outside, clear of the crawl space door.'),
    line('Condensate 2', 'condensate', [[181, SY + 2.7, 158], [181, SY + 2.6, 157.25], [158.5, SY + 2.35, 157.25], [158.5, SY + 2.25, 152.25], [158.5, 111.3, 152.25], [158.5, 109.8, 13], [158.5, -16.5, 13], [158.5, -17, zN - 3]], 'Cooling season only: down in the wall, north between two joists over the living room, down in the chase beside the bath 2 stack and out. Gravity all the way, no pump.'),
    // ---------- propane ----------
    line('Propane main', 'gas', [[631, G + 54, 222], [611, G + 54, 222], [611, G - 18, 222], [611, G - 18, 132], [xE + 2.3, G - 18, 132], [xE + 2.3, -9.6, 132], [470.2, -9.6, 132], [470.2, -14, 132], [470.2, -14, 226.2], [470.2, F2 + 1.8, 226.2], [472.4, F2 + 1.8, 226.2], [472.4, F2 + 1.8, 165], [472.4, F2 + 48.5, 165]], 'From the regulator on the tanks, 18″ below ground to a riser at the house, in through the wall just above the ground, then up the corner chase to the water heater. ⚠ Sized by the gas fitter; bonded; a shut-off at each appliance.'),
    line('Propane to stove', 'gas', [[470.2, -14, 132], [440, -14, 132], [440, GAS, 132], [186, GAS, 132], [186, GAS, 16], [186, 6, 16]], 'Under the joists, over the ducts, to the stove.'),
    // ---------- hot water ----------
    line('Cold water', 'cold', [[286, WATER, 219], [286, WATER, 184], [296, WATER, 184]], 'From the existing service to the manifold.'),
    { id: 'Water manifold', type: 'Hot and cold PEX manifold', kind: 'unit', color: '#5b6b78', boxes: [[296, -12.5, 178, 312, WATER + 0.5, 190]], notes: 'Within reach of the floor hatch. A ½″ line with its own shut-off runs to each fixture (not drawn).' },
    line('Cold water to heater', 'cold', [[312, WATER, 187.5], [455, WATER, 187.5], [455, -12.3, 187.5], [466.5, -12.3, 187.5], [466.5, -12.3, 225.7], [466.5, F2 + 5.4, 225.7], [472.4, F2 + 5.4, 225.7], [472.4, F2 + 5.4, 175.5], [472.4, F2 + 48.5, 175.5]], 'Along the crawl space and up the corner chase with the laundry drain.'),
    line('Hot water from heater', 'hot', [[472.4, F2 + 48.5, 170], [472.4, F2 + 3.6, 170], [472.4, F2 + 3.6, 225.7], [468.3, F2 + 3.6, 225.7], [468.3, -12.3, 225.7], [468.3, -12.3, 184.5], [455, -12.3, 184.5], [455, WATER, 184.5], [312, WATER, 184.5]], 'Insulated, back down to the manifold.'),
    line('Water heater vent', 'flue', [[468, F2 + 74, 169.25], [468, F2 + 80, 169.25], [xE + 5, F2 + 80, 169.25]], 'Concentric 3″ / 5″ vent straight out through the east wall, more than 3′ from window U11.'),
    line('Stove vent', 'flue', [[191, 22, 10], [191, 22, zN - 4]], 'Out through the north wall, more than 12″ from window N2. ⚠ Shield it where it can be touched.', { d: 6 }),
    // ---------- warm floors ----------
    { id: 'Heat mat (bath 1)', kind: 'mat', boxes: [[30, 0.05, 174, 100, 0.35, 203]], notes: NOTES.mat },
    { id: 'Heat mat (bath 2)', kind: 'mat', boxes: [[186, F2 + 0.05, 45, 214, F2 + 0.35, 147]], notes: NOTES.mat },
    // (labels for the equipment that is drawn as fixtures)
    { id: 'Heat pump label', kind: 'unit', label: 'Heat pump', labelAt: [414, 22, zN - 12] },
    { id: 'Tank label', kind: 'gas', label: 'Propane', labelAt: [507, 24, 132] },
    { id: 'Heater label', kind: 'hot', label: 'Water heater', labelAt: [468, F2 + 86, 169] },
    { id: 'Stove label', kind: 'gas', label: 'Backup stove', labelAt: [191, 36, 18] },
  ];
  const registers = [
    register('Living', [212, 0, 10.6, 222, 0.3, 14.6], 70, { note: 'In the floor under window N2.' }),
    register('Bedroom 1', [10.7, 0, 67, 14.7, 0.3, 77], 70, { note: 'In the floor under window W1.' }),
    register('Bath 1', [101, 0, 162, 105, 0.3, 172], 45),
    register('Kitchen north', [449.3, 0.5, 69, 449.9, 3.5, 81], 85, { note: 'In the toe kick.' }),
    register('Kitchen south', [449.3, 0.5, 159, 449.9, 3.5, 171], 85, { note: 'In the toe kick.' }),
    register('Dining', [343, 0, 208, 347, 0.3, 220], 65),
    register('First floor return', [274, 0, 9.5, 304, 0.3, 21.5], 420, { ret: true, note: '30″ × 12″ in the floor behind the sofa, strong enough to walk on; the filter lifts out.' }),
    register('Bath 2', [204.5, 99, 149.5, 213.5, 105, 150], 40, { up: true }),
    register('Bedroom 2', [296, 99, 149.5, 316, 105, 150], 55, { up: true, note: 'High on the wall, over the door.' }),
    register('Bedroom 3', [354, 99, 149.5, 382, 105, 150], 95, { up: true, note: 'High on the wall, over the door.' }),
    register('Hall', [298, 95.7, 179, 318, 96, 187], 80, { up: true, note: 'In the underside of the soffit.' }),
    register('Laundry', [400.5, 99, 166, 401, 105, 176], 30, { up: true, note: 'Over the door.' }),
    register('Second floor return', [158, 95.7, 159, 169.5, 96, 185], 300, { up: true, ret: true, note: 'In the underside of the soffit; the filter lifts out.' }),
  ];
  const fixtures = [
    ...outdoorUnit(396, zN - 18.5, GH), ...propane(616, [190, 224], G),
    cover('Line set cover', [395.5, GH + 24, zN - 2.8, 400.5, F2 - 5, zN + 1.5], coverColor),
    { id: 'Backup stove', type: 'Direct-vent propane stove', kind: 'stove', x: 179, z: 10, width: 24, depth: 16, facing: 'south', height: 29, label: false, hvac: true, notes: NOTES.stove },
    { id: 'Stove vent cap', type: 'Direct-vent terminal', kind: 'box', x: 186, z: zN - 5, width: 10, depth: 6.5, height: 10, bottom: 17, color: '#26282a', label: false, hvac: true, notes: 'More than 12″ from window N2. ⚠ Shield it where it can be touched.' },
    { id: 'Water heater vent cap', type: 'Direct-vent terminal', kind: 'box', x: W, z: 166, width: 8, depth: 6.5, height: 6.5, bottom: F2 + 76.75, color: '#e6e5df', label: false, hvac: true, notes: 'For the tankless water heater, high on the east gable wall.' },
  ];
  const upper = [
    { id: 'Hall soffit', type: 'Dropped ceiling (ducts)', kind: 'soffit', x: 156.5, z: 154.5, width: 239.5, depth: 36, facing: 'south', bottom: SOFFIT.bottom, height: SOFFIT.height, label: false, hvac: 'ghost',
      lights: [[49.5, 18], [97.5, 18], [151.5, 18], [202.5, 18]], notes: 'Drywall box over the hall, 8′-0″ above the floor and 3′-0″ deep, for the air handler and ducts, inside the insulated house. LED downlights in its underside, with a removable panel under the air handler.' },
    { id: 'Water heater', type: 'Tankless water heater, propane', kind: 'box', x: 463, z: 160, width: 10.5, depth: 18.5, height: 27, bottom: 48, color: '#eceae5', label: false, hvac: true, notes: `On the laundry's east wall. ${NOTES.tankless}` },
  ];
  // the hall's lights under the soffit move into it
  const hall = v.upper.rooms.find((r) => r.name === 'Hall');
  hall.lights = hall.lights.filter(([, z]) => z > 190);
  // a chase as wide as its new pipes
  Object.assign(v.upper.fixtures.find((f) => f.id === 'Plumbing chase (laundry)'), { z: 224.5, depth: 9.5 });
  // what holds the soffit and air handler 2 up: a ledger on the hall's north wall and one beam
  // along the soffit's open south edge, wall to wall, with joists between them
  const zl = 156, zb = 188.25;
  const near = hallSupports(parts, {
    along: 'x', from: zl, to: zb,
    joists: [158, 172.75, 191.25, 207, 223, 239, 255, 271, 287, 303, 319, 335, 351, 367, 383, 395.25],
    furring: [170.5, 198, 214, 230, 246, 262, 278, 296.5, 319.5, 335, 351, 367, 383, 394.5],
    rods: [[174.25, 156.4], [174.25, 187.1], [189.75, 156.4], [189.75, 187.1]],
    clips: [[173.5, 174.6, 156.9], [173.5, 174.6, 187.1], [189.4, 190.5, 156.9], [189.4, 190.5, 187.1]],
    straps: [[223.75, 165, 177], [271.75, 165, 177], [319.75, 165, 177], [367.75, 167, 175]],
    ledgers: [[156.5, 396, 154.5, zl]], nailers: [[160, 396, 154.5, zl]],
    more: [
      { id: 'Soffit beam', type: '1¾″ × 11⅞″ LVL beam', boxes: [[156.5, F2 + 100.125, zb, 396, F2 + 112, 190]], notes: 'Along the open south edge of the dropped ceiling, 19′-11½″ from the patio wall to the laundry wall, hidden inside the face. Carries about 25 lb per foot; checked at 40 lb per foot, where it sags about 0.3″ (L/800) and is about a quarter stressed. ⚠ To be confirmed by the engineer.' },
      { id: 'Soffit edge', type: '2×4 under the beam', boxes: [[156.5, F2 + 96.625, zb, 396, F2 + 100.125, 189.75]], notes: 'Screwed up into the beam, for the drywall corner.' },
      { id: 'Beam studs', type: 'Doubled studs', boxes: [[151, F2 + 93, 187.6, 156.5, F2 + 116, 190.6], [396.5, F2, 189.5, 400, F2 + 116, 192.5], [396, F2 + 100.5, 180, 397.5, F2 + 111.75, 192.5]], notes: 'The beam hangs in a face-mount hanger at each end, up to about 430 lb. West end: doubled studs on the porch door\'s header. East end: a 2×12 let into the wall above the laundry door, on the doubled studs beside it. The refrigerant line\'s 2″ hole through those studs is below the hanger, with nail plates.' },
    ],
  });
  near('Air handler 2', 'Air handler 2, about 60 lb', [182.5, F2 + 103, 172]);
  near('Soffit joists', '2×4 joists', [255, F2 + 114, 166]);
  near('Soffit ledger', '2×4 ledger on the wall studs', [340, F2 + 116, 155]);
  near('Hanger rods', 'Four ⅜″ rods', [189.75, F2 + 117, 156.4]);
  near('Duct straps', 'Duct straps every 4′', [272, F2 + 94, 178]);
  near('Soffit beam', '1¾″ × 11⅞″ LVL beam, 20′ wall to wall', [330, F2 + 104, 192]);
  near('Beam studs', 'Doubled studs', [152, F2 + 121, 189]);
  v.supportView = { pos: [190, 385, 335], target: [262, 214, 172] };
  installHeat(v, { parts, fixtures, upper, registers });
  return v;
}
