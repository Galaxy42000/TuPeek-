// Shared by the raised first floors (crawl9.js, crawl11.js): pipe runs, and the steps and
// handrails that bring a raised door down to the ground. Inches, plan directions.
export const EXT = 7.625, W = 480, D = 240.5; // the block shell
export const FLOOR2 = 121.5, JOIST2_TOP = 120; // second floor: finished level, top of its 2×12s
const WASTE = '#2f8f57', VENT = '#e09a2b';
export const OLD = '#8a5a3a', COLD = '#2a62d6';
export const S = 1 / 48; // ¼″ per foot
const OD = { 1.5: 1.9, 2: 2.375, 3: 3.5, 4: 4.5 }; // outside diameters, Schedule 40 PVC
// a run through plan points [x, z], falling at ¼″ per foot from height y
export const fall = (y, pts) => pts.map((p, i) => { if (i) y -= S * Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); return [p[0], y, p[1]]; });
export const last = (r) => r[r.length - 1];
export const run = (id, size, path, kind, notes, o = {}) => ({ id, size, kind, d: OD[size], color: kind === 'vent' ? VENT : WASTE, type: `${kind === 'vent' ? 'Vent' : 'Drain'}, ${{ 1.5: '1½', 2: '2', 3: '3', 4: '4' }[size]}″ PVC`, path, notes, ...o });

// a straight flight from a platform edge down to the ground: `at` is the middle of the edge
// [x, z], `dir` the way down [dx, dz], `width` across it, `top` the platform, `n` risers
export function flight({ id, at, dir, width, top, grade, n, tread = 11 }) {
  const rise = (top - grade) / n, [dx, dz] = dir, w = width / 2;
  const steps = Array.from({ length: n - 1 }, (_, i) => {
    const a = i * tread, b = a + tread, xs = dx ? [at[0] + dx * a, at[0] + dx * b] : [at[0] - w, at[0] + w], zs = dz ? [at[1] + dz * a, at[1] + dz * b] : [at[1] - w, at[1] + w];
    return { id: `${id} step ${i + 1}`, type: 'Step', material: 'deck', materials: ['raisedPorch'], box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], top: top - (i + 1) * rise };
  });
  const going = (n - 1) * tread, low = top - (n - 1) * rise + 36;
  const rails = [-1, 1].map((s, i) => {
    const px = at[0] + (dz ? s * (w - 2) : 0), pz = at[1] + (dx ? s * (w - 2) : 0), P = (d, y) => [px + dx * d, y, pz + dz * d];
    return { id: `${id} handrail ${i + 1}`, path: [P(-1, top + 36), P(going, low), P(going + 11, low)], foot: [top, undefined, grade], notes: 'Graspable handrail, 36″ above the nosings (needed where there are four or more risers).' };
  });
  return { steps, rails, rise };
}
