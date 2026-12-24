// ============================================================================
//  Heating, cooling and hot water for versions 9, 10 and 11 (heat9.js, heat11.js):
//  one cold-climate heat pump outside; a slim ducted air handler in the crawl space for
//  the first floor and one in a dropped ceiling over the hall for the second; a small
//  direct-vent propane stove as backup; a wall-hung propane tankless water heater.
//  Inches, plan directions; heights from the finished first floor. Parts are drawn by
//  js/hvacBuilder.js. Sizing: STRUCTURE.md, "Heating, cooling and hot water".
//  ⚠ A concept layout: the installer has to size it with Manual J, S and D.
// ============================================================================
import { FLOOR2 } from './crawlShared.js';
export const DUCT = -12.7, GAS = -7.6, WATER = -8.5; // centre heights in the crawl space, under the joists (−7)
export const SOFFIT = { bottom: 96, height: 16, duct: 102 }; // the dropped ceiling over the hall, from the second floor
const box = (id, type, kind, boxes, notes, o = {}) => ({ id, type, kind, boxes, notes, ...o });
export const duct = (id, path, d, notes, o = {}) => ({ id, kind: 'supply', type: `Supply duct, ${d}″ round, insulated`, path, d, notes, ...o });
export const trunk = (id, boxes, notes, o = {}) => box(id, 'Supply trunk, insulated', 'supply', boxes, notes, o);
export const line = (id, kind, path, notes, o = {}) => ({ id, kind, path, notes, ...o });
export const unit = (id, b, notes, o = {}) => box(id, 'Slim ducted air handler', 'unit', [b], notes, o);
export const plenum = (id, kind, boxes, notes) => box(id, kind === 'return' ? 'Return air plenum' : 'Supply plenum', kind, boxes, notes);

// a register: what is seen in the room (a fixture) and its mark in the heating layer.
// at: [x0, y0, z0, x1, y1, z1] from the floor it is on
export function register(room, at, cfm, { up = false, ret = false, note = '' } = {}) {
  const [x0, y0, z0, x1, y1, z1] = at, Y = up ? FLOOR2 : 0, id = `${ret ? 'Return grille' : 'Register'} (${room})`;
  const notes = `${ret ? 'Return air' : 'Supply air'}, about ${cfm} cfm.${note ? ` ${note}` : ''}`;
  return {
    up,
    fixture: { id, type: ret ? 'Return air grille with filter' : 'Supply register', kind: 'box', x: x0, z: z0, width: x1 - x0, depth: z1 - z0, height: y1 - y0, bottom: y0, color: '#d9dadb', label: false, hvac: true, notes },
    part: { id, type: ret ? 'Return air grille' : 'Supply register', kind: ret ? 'return' : 'supply', boxes: [[x0, y0 + Y, z0, x1, y1 + Y, z1]], notes, label: ret ? 'Return air' : room.replace(/ (north|south)$/, ''), labelAt: [(x0 + x1) / 2, (y0 + y1) / 2 + Y + 5, (z0 + z1) / 2] },
  };
}

// the outdoor unit on the north wall, tight to the house and so inside the eave line
export const outdoorUnit = (x, z, grade) => [
  { id: 'Heat pump stand', type: 'Equipment stand', kind: 'box', x: x + 1, z: z + 1, width: 35, depth: 11, height: 18, bottom: grade, color: '#5a5f63', label: false, hvac: true, notes: 'Holds the outdoor unit 18″ above the ground, over the snow and its own defrost ice.' },
  { id: 'Heat pump', type: 'Outdoor unit, cold-climate heat pump, 2 tons', kind: 'box', x, z, width: 37, depth: 13, height: 38, bottom: grade + 18, color: '#e3e3df', grille: 'north', label: false, hvac: true,
    notes: 'Two-zone cold-climate inverter heat pump, 24,000 BTU/h class: heats and cools. Choose a model rated for about 24,000 BTU/h or more at 5 °F. Set close to the wall, inside the eave line. ⚠ Put snow guards on the roof above it, and keep 3′ clear in front. Needs its own 240 V circuit with a disconnect in sight.' },
];
// two 120-gallon upright propane cylinders against the east wall
export const propane = (x, zs, grade) => zs.map((z, i) => ({ id: `Propane tank ${i + 1}`, type: '120-gallon propane cylinder', kind: 'tank', x, z, width: 30, height: 56, bottom: grade, color: '#e9e8e2', label: false, hvac: true,
  notes: 'One of two 120-gallon upright cylinders on a concrete pad, feeding the water heater and the backup stove. Cylinders under 125 gallons may stand beside the house, at least 5′ from openings below their relief valve and 10′ from the heat pump and any vent or air intake. ⚠ The supplier confirms the place, and the size for the coldest days.' }));
// a line-set cover on the outside of the house: [x0, y0, z0, x1, y1, z1]
export const cover = (id, [x0, y0, z0, x1, y1, z1], color) => ({ id, type: 'Line set cover', kind: 'box', x: x0, z: z0, width: x1 - x0, depth: z1 - z0, height: y1 - y0, bottom: y0, color, label: false, hvac: true, notes: 'Painted metal cover over the insulated refrigerant lines to the second-floor air handler. The hole through the wall is sealed and flashed.' });

export const NOTES = {
  outside: 'Refrigerant lines in insulation, 1.8″ over all, drawn as one.',
  tankless: 'Condensing propane tankless water heater, 160,000–180,000 BTU/h, sealed combustion (it takes its air from outside), with a recirculation pump so hot water reaches the far bath quickly. Hot and cold drop to a manifold in the crawl space; ½″ PEX runs from there to each fixture (not drawn). Its condensate goes through a neutralizer into the washer standpipe. Has built-in freeze protection, which needs power.',
  stove: 'Small direct-vent propane stove, about 20,000 BTU/h: backup heat when the power is out. Choose a model with a standing pilot or battery ignition, so it lights without mains power. Its vent goes straight out through the wall. ⚠ Clearances per the maker.',
  ahCrawl: 'Slim ducted indoor unit hung from the joists on isolators, about 36″ × 28″ × 10″. The crawl space is 30″ high from the outside door to here, so the unit can be reached and replaced through the 36″ × 28″ door. Leave a 30″ × 30″ clear space beside it, with a light and an outlet.',
  ahHall: 'Slim ducted indoor unit, about 28″ × 25″ × 9″, in the dropped ceiling over the hall. Serviced through a removable panel in the soffit.',
  mat: 'Electric heat mat under the tile, on its own thermostat, for a warm floor. Not needed to heat the room.',
};

// add everything to version `v`
export function installHeat(v, { parts, fixtures, upper, registers }) {
  v.fixtures.push(...fixtures, ...registers.filter((r) => !r.up).map((r) => r.fixture));
  v.upper.fixtures.push(...upper, ...registers.filter((r) => r.up).map((r) => r.fixture));
  v.hvac = [...parts, ...registers.map((r) => r.part)];
}
