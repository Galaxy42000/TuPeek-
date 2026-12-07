import * as THREE from 'three';
import { addBox } from './geometry.js';

// Roof for the building (see `roof` in rooms/building.js), in plan x/z inches. A gable
// roof: two slopes up to a ridge down the middle, with the wall below each end running
// up to the roof as a gable.
//  • x0, z0, x1, z1: outside faces of the walls the roof sits on;
//  • ridge: 'z' = the ridge runs north–south (gables on the north and south walls),
//    'x' = it runs east–west (gables on the west and east walls);
//  • plate: height of the roof surface straight above the outside face of an eave wall;
//  • pitch: rise per inch of run (6 / 12 = a 6-in-12 roof);
//  • overhang: how far the eaves reach past the walls; rake: the same at the gable ends;
//  • fascia: depth of the white fascia boards round the edge;
//  • corners: [x, z, outward x sign, outward z sign] of outside corners (corner boards);
//  • lights: [x, z] of recessed lights in the eave soffits.
// White fascia on every edge, soffits under the eaves. heightAt(x, z) is the height of the
// roof surface at a point, used to run the siding and the wall framing up to the roof;
// `under` is the depth of the roof below that surface.

// Plan frame of a gable roof: u runs along the ridge, v across it. P(u, y, v) → [x, y, z].
export function gableGeometry(R) {
  const alongZ = R.ridge === 'z';
  const [u0, u1, v0, v1] = alongZ ? [R.z0, R.z1, R.x0, R.x1] : [R.x0, R.x1, R.z0, R.z1];
  const vm = (v0 + v1) / 2, half = (v1 - v0) / 2;
  const h = (v) => R.plate + R.pitch * (half - Math.abs(v - vm));
  return {
    u0, u1, v0, v1, vm, half, h, ridgeY: h(vm),
    P: alongZ ? (u, y, v) => [v, y, u] : (u, y, v) => [u, y, v],
    uv: alongZ ? (x, z) => [z, x] : (x, z) => [x, z],
    along: alongZ ? [0, 1] : [1, 0], // plan unit vectors
    across: alongZ ? [1, 0] : [0, 1],
  };
}

// Planar polygon [[x, y, z], ...] → mesh; uv: u along `along` (unit plan vector), v up the slope.
function face(pts, mat, along) {
  const pos = [], uv = [];
  const [o] = pts;
  for (let i = 1; i + 1 < pts.length; i++) {
    for (const p of [pts[0], pts[i], pts[i + 1]]) {
      pos.push(...p);
      const dx = p[0] - o[0], dz = p[2] - o[2];
      const u = dx * along[0] + dz * along[1];
      const flat = -dx * along[1] + dz * along[0];
      uv.push(u, Math.hypot(flat, p[1] - o[1]) * Math.sign(p[1] - o[1] || 1));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// A board hanging below the line a → b (plan points with heights), `drop` deep, 1″ thick,
// on the side given by out = outward plan unit vector.
function board(parent, mat, a, b, drop, out) {
  const d = 1, ox = out[0] * d, oz = out[1] * d;
  const p = (q, dy, s) => [q[0] + ox * s, q[1] + dy, q[2] + oz * s];
  const quads = [
    [p(a, 0.5, 1), p(b, 0.5, 1), p(b, -drop, 1), p(a, -drop, 1)], // outer face
    [p(a, -drop, 0), p(b, -drop, 0), p(b, -drop, 1), p(a, -drop, 1)], // bottom
    [p(a, 0.5, 0), p(b, 0.5, 0), p(b, 0.5, 1), p(a, 0.5, 1)], // top
  ];
  const along = [b[0] - a[0], b[2] - a[2]], len = Math.hypot(...along) || 1;
  for (const q of quads) parent.add(face(q, mat, [along[0] / len, along[1] / len]));
}

export function buildRoof(cfg, M) {
  const R = cfg.roof;
  const group = new THREE.Group();
  group.name = 'roof';
  const O = R.overhang ?? 12, K = R.rake ?? O, F = R.fascia ?? 6;
  const g = gableGeometry(R);
  const { P, h, vm, ridgeY, along, across } = g;
  const ua = g.u0 - K, ub = g.u1 + K; // ends of the roof, past the gables
  const eaves = [{ v: g.v0 - O, wall: g.v0, out: -1 }, { v: g.v1 + O, wall: g.v1, out: 1 }];
  const outVec = (s, vec) => [vec[0] * s, vec[1] * s];

  // the two slopes: shingles on top, the underside of the sheathing 4″ below
  for (const e of eaves) {
    const pts = [P(ua, h(e.v), e.v), P(ub, h(e.v), e.v), P(ub, ridgeY, vm), P(ua, ridgeY, vm)];
    group.add(face(pts, M.shingles, along));
    group.add(face(pts.map(([x, y, z]) => [x, y - 4, z]), M.roofUnder, along));
  }

  // fascia: level along the eaves, sloped up the rakes at both gable ends
  for (const e of eaves) board(group, M.fascia, P(ua, h(e.v), e.v), P(ub, h(e.v), e.v), F, outVec(e.out, across));
  for (const [u, s] of [[ua, -1], [ub, 1]]) {
    for (const e of eaves) board(group, M.fascia, P(u, h(e.v), e.v), P(u, ridgeY, vm), F, outVec(s, along));
  }

  // exposed timbers (R.timbers, a Pacific Northwest look): open eaves with the cedar underside
  // of the roof showing, rafter tails every 24″ along the eaves, and at each gable end
  // heavy timber outlookers under the rake with knee braces down to the wall
  if (R.timbers) {
    const T = M.timber;
    const beam = (a, b, w, d) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, d, w), T);
      m.position.copy(A).lerp(B, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), B.clone().sub(A).normalize());
      m.castShadow = m.receiveShadow = true;
      group.add(m);
    };
    for (const e of eaves) {
      for (let u = g.u0 + 12; u < g.u1 - 6; u += 24) {
        const yw = h(e.wall) - 4 - 3.5, ye = h(e.v + -e.out * 3) - 4 - 3.5;
        beam(P(u, yw, e.wall), P(u, ye, e.v - e.out * 3), 3, 7); // rafter tail
      }
    }
    for (const [uw, s] of [[g.u0, -1], [g.u1, 1]]) {
      for (const f of [-0.6, 0, 0.6]) {
        const v = vm + f * g.half, y = h(v) - 4 - 4;
        const end = uw + s * (K - 3);
        beam(P(uw, y, v), P(end, y, v), 6, 8); // outlooker
        // knee brace at 45°, its top meeting the underside of the timber above it (the ridge
        // beam at the peak), its foot no lower than R.braceFrom (kept above the windows)
        const run = Math.min(K - 8, 36, y - 4 - (R.braceFrom ?? -Infinity)), yLow = y - 4 - run;
        if (run > 6) beam(P(uw, yLow, v), P(uw + s * run, y - 4, v), 5.5, 5.5); // knee brace
      }
    }
  }

  // soffits under the eaves, from the fascia back to the wall, and their lights
  const yS = h(eaves[0].v) - F;
  const soffit = (uA, uB, vA, vB) => {
    const [xa, , za] = P(uA, 0, vA), [xb, , zb] = P(uB, 0, vB);
    addBox(group, M.soffit, Math.min(xa, xb), yS - 0.5, Math.min(za, zb), Math.abs(xb - xa), 0.5, Math.abs(zb - za), { cast: false });
  };
  if (!R.timbers) for (const e of eaves) soffit(ua, ub, Math.min(e.v, e.wall), Math.max(e.v, e.wall)); // (open eaves with exposed timbers)
  for (const [x, z] of R.lights || []) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.3, 20), M.canLens);
    l.position.set(x, yS - 0.6, z);
    group.add(l);
  }

  const heightAt = (x, z) => h(g.uv(x, z)[1]);
  // under: how far below the surface the underside of the roof is (siding and corner
  // boards stop there, so they don't show through the shingles)
  return { group, heightAt, under: 4.5, top: ridgeY };
}
