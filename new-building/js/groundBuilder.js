import * as THREE from 'three';
import { groundAt } from '../rooms/grading.js';

// The filled ground round a house with cfg.grading (rooms/grading.js): a fine grid that follows
// groundAt, with holes for the house, the crawl space door's cut and the steps. It runs on a
// little below the existing ground, so the two meet cleanly at the foot of the bank.
// color(x, z) → [r, g, b] optional.
export function gradedGround(cfg, mat, color) {
  const g = cfg.grading, o = g.out, x0 = -o - g.toe.w - 12, x1 = g.W + o + g.toe.e + 12, z0 = -o - g.toe.n - 12, z1 = g.D + o + g.toe.s + 12;
  const lines = (a, b, at) => {
    const s = [...new Set([a, b, ...at.filter((v) => v > a && v < b)])].sort((p, q) => p - q), out = [];
    s.forEach((v, i) => { if (!i) return out.push(v); const p = s[i - 1], n = Math.ceil((v - p) / 10); for (let k = 1; k <= n; k++) out.push(p + ((v - p) * k) / n); });
    return out;
  };
  const xs = lines(x0, x1, [0, g.W, -o, g.W + o, -o - g.bench.w, g.W + o + g.bench.e, ...g.cuts.flatMap((c) => [c[0], c[2]])]);
  const zs = lines(z0, z1, [0, g.D, -o, g.D + o, -o - g.bench.n, g.D + o + g.bench.s, ...g.cuts.flatMap((c) => [c[1], c[3]])]);
  const pos = [], uv = [], col = [], idx = [], h = (x, z) => groundAt(cfg, x, z, { cut: false, clamp: false });
  for (const z of zs) for (const x of xs) { pos.push(x, h(x, z) - 0.6, z); uv.push(x, -z); col.push(...(color ? color(x, z) : [1, 1, 1])); }
  const n = xs.length;
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2;
    if (x > 0 && x < g.W && z > 0 && z < g.D) continue;
    if (g.cuts.some((c) => x > c[0] && x < c[2] && z > c[1] && z < c[3])) continue;
    const a = j * n + i, q = [a, a + 1, a + n, a + n + 1];
    if (q.every((k) => pos[k * 3 + 1] < g.low - 0.6)) continue;
    idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.name = 'graded ground';
  m.receiveShadow = true;
  return m;
}

// the low stone walls that hold it: tops that follow the ground, `over` above it
export function gradingWalls(root, cfg, mat, tag) {
  const g = cfg.grading;
  for (const w of g.walls) {
    const ns = w.x0 !== undefined, c = ns ? (w.x0 + w.x1) / 2 : (w.z0 + w.z1) / 2, t = ns ? w.x1 - w.x0 : w.z1 - w.z0;
    const n = 24, len = Math.abs(w.to - w.from), dir = Math.sign(w.to - w.from), y = (s) => { const p = w.from + dir * s; return groundAt(cfg, ns ? c : p, ns ? p : c, { cut: false }) + w.over; };
    const pts = [new THREE.Vector2(0, g.low - 6)];
    for (let i = 0; i <= n; i++) pts.push(new THREE.Vector2((len * i) / n, y((len * i) / n)));
    pts.push(new THREE.Vector2(len, g.low - 6));
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: t, bevelEnabled: false });
    const m = new THREE.Mesh(geo, mat);
    // the shape's x runs from the house outward; its depth across the wall
    const X = ns ? new THREE.Vector3(0, 0, dir) : new THREE.Vector3(dir, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3().crossVectors(X, Y);
    m.matrixAutoUpdate = true;
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    const start = Z.x + Z.z > 0 ? (ns ? w.x0 : w.z0) : ns ? w.x1 : w.z1;
    m.position.set(ns ? start : w.from, 0, ns ? w.from : start);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    tag(m, { id: w.id, type: w.type, width: t, depth: Math.round(len), height: Math.round(y(0) - g.low), materials: ['bankSteps'], notes: w.notes });
  }
}
