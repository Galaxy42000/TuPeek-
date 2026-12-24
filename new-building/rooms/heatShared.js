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
// (grade: the ground where it stands)
export const outdoorUnit = (x, z, grade) => [
  { id: 'Heat pump stand', type: 'Equipment stand', kind: 'box', x: x + 1, z: z + 1, width: 35, depth: 11, height: 18, bottom: grade, color: '#5a5f63', label: false, hvac: true, notes: 'Holds the outdoor unit 18″ above the ground, over the snow and its own defrost ice.' },
  { id: 'Heat pump', type: 'Outdoor unit, cold-climate heat pump, 2 tons', kind: 'box', x, z, width: 37, depth: 13, height: 38, bottom: grade + 18, color: '#e3e3df', grille: 'north', label: false, hvac: true,
    notes: 'Two-zone cold-climate inverter heat pump, 24,000 BTU/h class: heats and cools. Choose a model rated for about 24,000 BTU/h or more at 5 °F. Set close to the wall, inside the eave line. ⚠ Put snow guards on the roof above it, and keep 3′ clear in front. Needs its own 240 V circuit with a disconnect in sight.' },
];
// two 120-gallon upright propane cylinders at the foot of the bank east of the house
export const propane = (x, zs, grade) => zs.map((z, i) => ({ id: `Propane tank ${i + 1}`, type: '120-gallon propane cylinder', kind: 'tank', x, z, width: 30, height: 56, bottom: grade, color: '#e9e8e2', label: false, hvac: true,
  notes: 'One of two 120-gallon upright cylinders on a concrete pad, feeding the water heater and the backup stove. They stand on the existing ground at the foot of the bank, about 11′ from the house, so they stay below the windows and clear of every opening and vent; a buried line runs to a riser at the wall. ⚠ The supplier confirms the place, and the size for the coldest days.' }));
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

// ---------- what holds up the second floor's air handler and its dropped ceiling ----------
// Nothing hangs from the roof: 2×4 joists across the top of the box carry the unit (on four
// rods), the ducts (on straps) and the lights and drywall below. `along` is the axis the box
// runs: 'x' (versions 9 and 10) or 'z' (version 11). Heights below are from the second floor.
export const HANG = { joist: [108.5, 112], beam: [100.125, 112], nailer: [96.625, 98.125], furring: [96.625, 97.5], lug: 105 };
const Y2 = ([a, b]) => [a + FLOOR2, b + FLOOR2];
const NEAR = ['Air handler 2', 'Return plenum 2', 'Supply plenum 2', 'Hall trunk', 'Hall takeoffs', 'Line set 2', 'Condensate 2'];
export function hallSupports(parts, { along, from, to, joists, furring, rods, clips, straps, ledgers, nailers, more = [] }) {
  const b3 = (a0, a1, [y0, y1], c0, c1) => (along === 'x' ? [a0, y0, c0, a1, y1, c1] : [c0, y0, a0, c1, y1, a1]);
  const wood = (id, type, boxes, notes) => ({ id, type, kind: 'wood', boxes, notes, near: {} });
  const steel = (id, type, boxes, notes) => ({ id, type, kind: 'steel', boxes, notes, near: {} });
  const J = Y2(HANG.joist), L = HANG.lug + FLOOR2;
  for (const p of parts) if (NEAR.includes(p.id)) p.near = {};
  parts.push(
    wood('Soffit joists', '2×4 joists, on edge', joists.map((a) => b3(a - 0.75, a + 0.75, J, from, to)), 'Across the top of the dropped ceiling, 16″ on centre or closer, in joist hangers at both ends. They carry the air handler and ducts below them. Not a storage loft: nothing goes on top.'),
    wood('Soffit ledger', '2×4 ledger', ledgers.map(([a0, a1, c0, c1]) => b3(a0, a1, J, c0, c1)), 'Screwed to every wall stud with two ¼″ × 4½″ structural screws, before the drywall.'),
    wood('Soffit nailer', '2×2 nailer', nailers.map(([a0, a1, c0, c1]) => b3(a0, a1, Y2(HANG.nailer), c0, c1)), 'Holds the edge of the drywall.'),
    { ...steel('Drywall furring', '⅞″ steel furring channel', furring.map((a) => b3(a - 0.75, a + 0.75, Y2(HANG.furring), from, to)), 'Carries the ⅝″ drywall and the lights, separate from the air handler so vibration does not reach the ceiling. Left out under the air handler, where the 26″-wide access panel is.'), color: '#c3cacd' },
    { ...steel('Hanger rods', '⅜″ threaded rods, four', rods.map(([a, c]) => b3(a - 0.19, a + 0.19, [L - 1.2, J[1] - 1], c - 0.19, c + 0.19)), 'One at each corner of the unit, about 15 to 20 lb each (the unit weighs about 60 lb). Each hangs from a steel angle clip on the side of a joist. Nuts above and below the unit\'s bracket set it level.'), },
    { ...steel('Rod clips and brackets', 'Steel angle clips, unit brackets', [...clips.map(([a0, a1, c]) => b3(a0, a1, [J[0] + 0.6, J[1] - 0.4], c - 0.8, c + 0.8)), ...rods.map(([a, c]) => b3(a - 0.8, a + 0.8, [L - 0.35, L - 0.2], c - 0.8, c + 0.8))], 'Each clip has two ¼″ × 1½″ structural screws into the joist. The brackets come with the unit.') },
    { ...steel('Vibration isolators', 'Rubber isolators, four', rods.map(([a, c]) => b3(a - 0.6, a + 0.6, [L - 0.2, L + 0.8], c - 0.6, c + 0.6)), 'A rubber isolator under each nut keeps the fan\'s hum out of the framing. The ducts join the unit through flexible canvas collars for the same reason.'), color: '#1f2224' },
    steel('Duct straps', '1″ galvanized straps', straps.flatMap(([a, c0, c1]) => [b3(a, a + 1, [FLOOR2 + 97.85, J[1] - 0.5], c0 - 0.15, c0), b3(a, a + 1, [FLOOR2 + 97.85, J[1] - 0.5], c1, c1 + 0.15), b3(a, a + 1, [FLOOR2 + 97.85, FLOOR2 + 98], c0, c1)]), 'Under the hall duct every 4′ or so, screwed to the side of a joist.'),
    ...more.map((p) => ({ kind: 'wood', near: {}, ...p })),
  );
  const near = (id, label, at) => { parts.find((p) => p.id === id).near = { label, at }; };
  return near;
}
