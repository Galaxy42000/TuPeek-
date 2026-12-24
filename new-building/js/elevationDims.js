import { gableGeometry } from './roofBuilder.js';
import { fmtFt } from './units.js';

// Height dimensions for the blueprint elevations (the Dimensions checkbox): strings of
// dimensions beside the building, worked out from the same config the model is built from.
// Every height is in inches from the finished first floor. A column is a list of
// { a, b, name } drawn one above the other on the same line, nearest the house first;
// `phone: false` leaves a column out on a narrow screen.
const seg = (a, b, name) => ({ a, b, name });
const column = (list, phone = true) => ({ phone, list: list.filter((s) => s.b - s.a > 0.5) });

// the outside wall of the upper floor the dimensions stand beside: where its roof starts
// (`eave`, the roof's surface over the wall's outside face) and how high it is inside
function wallHeights(cfg, side) {
  const g = gableGeometry(cfg.roof), alongX = cfg.roof.ridge !== 'z';
  const low = alongX ? 'north' : 'west', out = side === low ? -1 : 1;
  const s = g.slopes.find((q) => q.out === out), base = Math.min(...g.slopes.map((q) => q.h(q.wall)));
  const eave = s.h(s.wall);
  return { eave, inside: cfg.upper.floor + cfg.upper.height + eave - base, ridge: g.ridgeY };
}

// The ground beside the house: the finished ground at the wall, and the existing ground
// where the house's ground is filled up over it.
const grounds = (cfg) => ({ low: cfg.grade ?? 0, wall: cfg.grading?.wall ?? cfg.grade ?? 0 });

// `beside` is the plan side of the house the dimensions stand on, `facing` the side that
// is looked at. For a view square on to an eave wall the wall is that one; for a gable
// end it is the eave wall on the side of the dimensions.
export function buildingHeights(cfg, facing, beside) {
  const gable = (cfg.roof.ridge !== 'z') === (facing === 'east' || facing === 'west');
  const F2 = cfg.upper.floor, CH = cfg.ceilingHeight ?? cfg.height;
  const { eave, inside, ridge } = wallHeights(cfg, gable ? beside : facing), { low, wall } = grounds(cfg);
  return [
    column([seg(wall, 0, 'Ground to floor'), seg(0, F2, 'First-floor wall'), seg(F2, eave, 'Second-floor wall'), seg(eave, ridge, 'Roof')]),
    column([seg(0, CH, 'Inside, 1st floor'), seg(F2, inside, 'Inside, 2nd floor')], false),
    column([seg(wall, eave, 'Outside wall')], false),
    column([seg(low, wall, 'Added ground'), seg(wall, ridge, 'Total height')]),
  ];
}
export const totalHeight = (cfg) => [column([seg(grounds(cfg).wall, gableGeometry(cfg.roof).ridgeY, 'Total')])];

// One floor on its own (level 1 or 2), and the crawl space.
export function floorHeights(cfg, level, facing, beside) {
  const [chain, inner] = buildingHeights(cfg, facing, beside), F2 = cfg.upper?.floor;
  if (level === 'crawl') return [column([seg(cfg.crawl.slab, 0, 'Slab to floor')])];
  if (level === 1) return [column([chain.list.find((s) => s.b === 0), inner.list[0]].filter(Boolean))];
  const two = chain.list.filter((s) => s.a >= F2);
  return [column([inner.list[1]]), column([two[0]]), column([seg(F2, two.at(-1).b, 'Floor to ridge')])];
}

// A single room: its ceiling, from the low side to the high side where it follows the roof.
export function roomHeights(cfg, upstairs, name) {
  const rooms = (upstairs ? cfg.upper.rooms : cfg.rooms) || [], own = rooms.find((r) => r.name === name);
  if (!own) return [];
  const all = [own, ...(own.with || []).map((n) => rooms.find((r) => r.name === n)).filter(Boolean)];
  const box = { x0: Math.min(...all.map((r) => r.x0)), x1: Math.max(...all.map((r) => r.x1)), z0: Math.min(...all.map((r) => r.z0)), z1: Math.max(...all.map((r) => r.z1)) };
  if (!upstairs) return [column([seg(0, cfg.ceilingHeight ?? cfg.height, 'Ceiling')])];
  const U = cfg.upper, F2 = U.floor, R = cfg.roof, g = gableGeometry(R);
  const [a, b] = R.ridge === 'z' ? [box.x0, box.x1] : [box.z0, box.z1];
  const mid = (box.x0 + box.x1) / 2;
  if ((R.open || []).some((o) => mid < (o.to ?? Infinity) && mid > (o.from ?? -Infinity) && (o.side === 'north') === ((a + b) / 2 < g.vm))) {
    return [column([seg(F2, F2 + (U.guards?.at(-1)?.height ?? 42), 'Railing')])];
  }
  // the ceiling is parallel to the roof, `drop` below it, and meets the eave walls' inside faces at U.height
  const drop = R.plate + R.pitch * 6.5 - F2 - U.height;
  const at = [a, b, ...(a < g.vm && b > g.vm ? [g.vm - 0.01, g.vm + 0.01] : [])].map((v) => g.h(Math.min(Math.max(v, g.v0 + 6.5), g.v1 - 6.5)) - drop);
  const lo = Math.min(...at), hi = Math.max(...at);
  const box2 = (U.fixtures || []).find((f) => f.kind === 'soffit' && f.x < box.x1 - 12 && f.x + f.width > box.x0 + 12 && f.z < box.z1 - 12 && f.z + f.depth > box.z0 + 12);
  return [
    ...(box2 ? [column([seg(F2, F2 + box2.bottom, 'Dropped ceiling')])] : []),
    column([seg(F2, lo, hi - lo > 0.5 ? 'Ceiling, low side' : 'Ceiling')]),
    ...(hi - lo > 0.5 ? [column([seg(F2, hi, 'Ceiling, high side')])] : []),
  ];
}

// The label's two lines: what is measured, and how much.
export const dimHtml = (s) => `<small>${s.name}</small><b>${fmtFt(s.b - s.a)}</b>`;
