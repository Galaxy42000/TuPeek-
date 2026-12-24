// The ground round the raised versions (9, 10 and 11): filled up against the house to 12″
// below the top of the subfloor, falling gently away for a few feet, then a 3-to-1 bank down
// to the existing ground; left at the existing ground in a walled cut in front of the crawl
// space door. Inches from the finished first floor, plan directions.
import { W, D, flight } from './crawlShared.js';
export const WALL = -12.75; // the ground at the wall: 12″ below the top of the subfloor (−¾″)
const FALL = 3, BANK = 3, TW = 8, TC = 6; // fall across the level part; the bank's run to rise; crawl door and step walls' thickness
export const BENCH = { n: 72, s: 110, w: 50, e: 50 }; // how far out the nearly level part runs on each side

// low: the existing ground; out: how far the walls' face stands out from the block; door: [x0, x1]
export function makeGrading(low, out, door) {
  const g = { wall: WALL, low, out, bench: BENCH, W, D, cuts: [], walls: [] };
  g.toe = Object.fromEntries(Object.entries(BENCH).map(([k, b]) => [k, b + (WALL - FALL - low) * BANK]));
  // the cut in front of the crawl space door, 12″ wider than it each side, between two stone walls
  g.door = [door[0] - 12, door[1] + 12];
  g.cuts.push([g.door[0], -out - g.toe.n - 1, g.door[1], -out]);
  for (const [i, x] of [[0, g.door[0] - TW], [1, g.door[1]]]) g.walls.push({ id: `Crawl door wall (${i ? 'east' : 'west'})`, type: 'Low stone retaining wall', x0: x, x1: x + TW, from: -out, to: -out - g.toe.n, over: 4,
    notes: `Holds the raised ground back beside the crawl space door, so the door stays at the existing ground: about 2′-8″ high at the house, dropping with the bank to nothing about ${Math.round(g.toe.n / 12)}′ out. Gravel and a drain between the two walls carry water away from the door. ⚠ Footing below frost and drainage behind it to be designed.` });
  return g;
}
// the ground's height at plan point (x, z). cut: leave out the cuts; clamp: stop at the existing ground
export function groundAt(cfg, x, z, { cut = true, clamp = true } = {}) {
  const g = cfg.grading;
  if (!g) return cfg.grade ?? 0;
  if (cut && g.cuts.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) return g.low;
  const o = g.out, drop = (d, b) => (d <= 0 ? 0 : d <= b ? (FALL * d) / b : FALL + (d - b) / BANK);
  const a = Math.max(drop(-o - x, g.bench.w), drop(x - g.W - o, g.bench.e)), b = Math.max(drop(-o - z, g.bench.n), drop(z - g.D - o, g.bench.s));
  const y = g.wall - Math.hypot(a, b);
  return clamp ? Math.max(g.low, y) : y;
}
// stone steps down the bank on side 'w', 'n' or 's', centred at `c` along it, `width` wide,
// between two low cheek walls; adds them to version v with a handrail
export function bankSteps(v, id, side, c, width) {
  const g = v.grading, b = g.bench[side], run = g.toe[side] - b, h = width / 2;
  const s0 = side === 's' ? g.D + g.out + b : -g.out - b, dir = side === 's' ? 1 : -1, s1 = s0 + dir * run, ew = side === 'w';
  const f = flight({ id, at: ew ? [s0, c] : [c, s0], dir: ew ? [dir, 0] : [0, dir], width, top: g.wall - FALL, grade: g.low, n: 4, tread: run / 3 });
  v.stoneSteps.push(...f.steps.map((s) => ({ ...s, type: 'Stone step', material: undefined, materials: ['bankSteps'], notes: 'Four 6¼″ risers with deep treads, set into the bank.' })));
  const [e0, e1] = [s0, s0 - dir * 8].sort((m, n) => m - n); // the stone edge at the top
  v.stoneSteps.push({ id: `${id} top edge`, type: 'Stone edge', materials: ['bankSteps'], box: ew ? [e0, c - h, e1, c + h] : [c - h, e0, c + h, e1], top: g.wall - FALL + 0.4 });
  v.handrails.push({ ...f.rails[0], id: `${id} handrail`, notes: 'Graspable handrail, 36″ above the nosings (needed where there are four or more risers).' });
  const [p, q] = [s0, s1].sort((m, n) => m - n);
  g.cuts.push(ew ? [p, c - h, q, c + h] : [c - h, p, c + h, q]);
  for (const k of [c - h - TC, c + h]) g.walls.push({ id: `${id} cheek wall`, type: 'Stone cheek wall', ...(ew ? { z0: k, z1: k + TC } : { x0: k, x1: k + TC }), from: s0, to: s1, over: 3, notes: 'Low stone edge holding the bank beside the steps.' });
}
