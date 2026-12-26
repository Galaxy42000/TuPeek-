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
//  • boxEnds: true boxes in the ends of the level soffits, under the rakes at the four corners;
//  • lights: [x, z] of recessed lights in the eave soffits.
// White fascia on every edge, soffits under the eaves. heightAt(x, z) is the height of the
// roof surface at a point, used to run the siding and the wall framing up to the roof;
// `under` is the depth of the roof below that surface.

// Plan frame of a gable roof: u runs along the ridge, v across it. P(u, y, v) → [x, y, z].
// R.split = { high: 'south' | 'north' | 'east' | 'west', step, lap } makes it a split gable:
// the slope on the `high` side is raised `step` inches at the ridge line and carries on
// `lap` inches past it, over the top of the lower slope; a clerestory wall of windows
// fills the step along the ridge line. `slopes` lists each slope: wall (v of its eave
// wall), top (v of its high edge), out (−1: the v0 side), h(v) its surface height.
export function gableGeometry(R) {
  const alongZ = R.ridge === 'z';
  const [u0, u1, v0, v1] = alongZ ? [R.z0, R.z1, R.x0, R.x1] : [R.x0, R.x1, R.z0, R.z1];
  const vm = (v0 + v1) / 2, half = (v1 - v0) / 2;
  const sp = R.split, hiSide = sp ? ({ south: 1, east: 1, north: -1, west: -1 }[sp.high] ?? 1) : 0;
  const slopeH = (out, raise) => (v) => R.plate + raise + R.pitch * (out < 0 ? v - v0 : v1 - v);
  const slopes = [-1, 1].map((out) => {
    const hi = out === hiSide;
    return { out, wall: out < 0 ? v0 : v1, top: hi ? vm - out * (sp.lap ?? 0) : vm, h: slopeH(out, hi ? sp.step : 0), high: hi };
  });
  // the surface over a point: the lower slope up to the ridge line, past it the other one
  const h = (v) => (v <= vm ? slopes[0] : slopes[1]).h(v);
  return {
    u0, u1, v0, v1, vm, half, h, slopes, split: !!sp, ridgeY: Math.max(...slopes.map((q) => q.h(q.top))),
    lowTop: Math.min(...slopes.map((q) => q.h(vm))), // top of the lower slope at the ridge line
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

// The roofing's raised seams as one mesh: at each u in `us`, a rib 1″ wide and 1½″ tall
// standing on the surface (pos(u, v) → [x, y, z] on it) from v = va to v = vb.
export function seamRibs(us, pos, va, vb, mat, { w = 1, h = 1.5 } = {}) {
  const P = [], idx = [];
  for (const u of us) {
    const c = [[u - w / 2, 0], [u - w / 2, h], [u + w / 2, h], [u + w / 2, 0]].map(([uu, dy]) => [va, vb].map((v) => { const p = pos(uu, v); return [p[0], p[1] + dy, p[2]]; }));
    // three long faces (two sides and the top) and the two ends (the material is two-sided)
    for (const [i, j] of [[0, 1], [1, 2], [2, 3]]) { const n = P.length / 3; P.push(...c[i][0], ...c[i][1], ...c[j][1], ...c[j][0]); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    for (const e of [0, 1]) { const n = P.length / 3; P.push(...c[0][e], ...c[1][e], ...c[2][e], ...c[3][e]); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  m.name = 'roof seams';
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
  const { P, vm, along, across } = g;
  // ends of the roof, past the gables (R.rakeStart / R.rakeEnd: a different overhang at the
  // u0 or u1 end, e.g. 0 where the roof dies into a taller wall)
  const ua = g.u0 - (R.rakeStart ?? K), ub = g.u1 + (R.rakeEnd ?? K);
  const outVec = (s, vec) => [vec[0] * s, vec[1] * s];
  // each slope: its eave (v of the roof edge past the wall), its high edge and its height;
  // R.open: [{ side, to }] leaves a slope off from the u0 end (west, or north with the ridge
  // along z) to u = to, open to the sky (a pergola over a porch); a = where the slope starts
  const alongZ = R.ridge === 'z';
  const sideOf = (q) => (q.out < 0 ? (alongZ ? 'west' : 'north') : alongZ ? 'east' : 'south');
  const slopes = g.slopes.map((q) => {
    const cut = (R.open || []).find((o) => o.side === sideOf(q));
    return { ...q, v: q.wall + q.out * (q.out < 0 ? R.overhangNorth ?? O : R.overhangSouth ?? O), a: cut ? cut.to : ua, cut: !!cut };
  });

  // the slopes: roofing on top, the underside of the sheathing 4″ below
  for (const q of slopes) {
    const pts = [P(q.a, q.h(q.v), q.v), P(ub, q.h(q.v), q.v), P(ub, q.h(q.top), q.top), P(q.a, q.h(q.top), q.top)];
    group.add(face(pts, M.shingles, along));
    group.add(face(pts.map(([x, y, z]) => [x, y - 4, z]), M.roofUnder, along));
    // standing-seam metal: a raised seam every 16″ running up the slope, on the seam lines
    // the panel texture draws
    if (cfg.palette.roofType === 'metal') {
      const us = [];
      for (let u = q.a + 0.55; u < ub - 0.3; u += 16) us.push(u);
      group.add(seamRibs(us, (u, v) => P(u, q.h(v), v), q.v, q.top, M.roofSeam));
    }
  }

  // fascia: level along the eaves, sloped up the rakes at both gable ends, and along the
  // free high edge of a split gable's upper slope
  for (const q of slopes) {
    board(group, M.fascia, P(q.a, q.h(q.v), q.v), P(ub, q.h(q.v), q.v), F, outVec(q.out, across));
    for (const [u, s] of [[q.a, -1], [ub, 1]]) board(group, M.fascia, P(u, q.h(q.v), q.v), P(u, q.h(q.top), q.top), F, outVec(s, along));
    if (q.high && g.split) board(group, M.fascia, P(q.a, q.h(q.top), q.top), P(ub, q.h(q.top), q.top), F, outVec(-q.out, across));
  }

  // split gable: the clerestory wall along the ridge line, from the lower slope's ceiling up
  // under the upper slope, with a continuous band of windows (R.split.glass tall)
  // (built apart from the roof, so it stays in rooms' views, which hide the roof)
  const clerestory = g.split ? new THREE.Group() : null;
  if (g.split) {
    const group = clerestory;
    const lo = slopes.find((q) => !q.high), hi = slopes.find((q) => q.high);
    const yLow = lo.h(vm), yTop = hi.h(vm) - 4.5, base = yLow - (cfg.roofDepth ?? 12), t = 5.5;
    const gl = R.split.glass ?? 36, g0 = yLow + 2, g1 = g0 + gl;
    const lowOut = lo.out; // the outside face of the clerestory looks over the lower slope
    const sideMats = (inMat, outMat) => { // box faces +x −x +y −y +z −z (ridge along x: z faces are the wall's faces)
      const zOut = lowOut < 0 ? 5 : 4, m = [outMat, outMat, outMat, inMat, inMat, inMat]; // (the underside shows in the rooms)
      m[zOut] = outMat; m[zOut === 5 ? 4 : 5] = inMat;
      return m;
    };
    const wallMats = sideMats(M.wall, M.sidingPlain ?? M.siding);
    const box = (y0, y1, mats) => {
      const [x0, , z0] = P(g.u0, 0, vm - t / 2), [x1, , z1] = P(g.u1, 0, vm + t / 2);
      addBox(group, mats, Math.min(x0, x1), y0, Math.min(z0, z1), Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0));
    };
    box(base, g0, wallMats); // under the windows (down to the lower ceiling)
    box(g1, yTop, wallMats); // header over them
    // the windows: frames every 4′ or so, glass between
    const Fm = M.frame, n = Math.max(1, Math.round((g.u1 - g.u0) / 48)), bay = (g.u1 - g.u0) / n;
    for (let i = 0; i <= n; i++) {
      const u = g.u0 + i * bay;
      const [x, , z] = P(Math.min(Math.max(u - 1, g.u0), g.u1 - 2), 0, vm - 2);
      const [x2, , z2] = P(Math.min(Math.max(u - 1, g.u0), g.u1 - 2) + 2, 0, vm + 2);
      addBox(group, Fm, Math.min(x, x2), g0, Math.min(z, z2), Math.abs(x2 - x) || 4, gl, Math.abs(z2 - z) || 4);
    }
    for (const y of [g0, g1 - 2]) {
      const [x0, , z0] = P(g.u0, 0, vm - 2), [x1, , z1] = P(g.u1, 0, vm + 2);
      addBox(group, Fm, Math.min(x0, x1), y, Math.min(z0, z1), Math.abs(x1 - x0), 2, Math.abs(z1 - z0));
    }
    const [x0, , z0] = P(g.u0, 0, vm - 0.1), [x1, , z1] = P(g.u1, 0, vm + 0.1);
    addBox(group, M.glass, Math.min(x0, x1), g0 + 2, Math.min(z0, z1), Math.abs(x1 - x0), gl - 4, Math.abs(z1 - z0), { cast: false });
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
      // its length along a→b, its depth kept plumb (no roll): x = the direction, z level, y up
      const X = B.clone().sub(A).normalize(), Z = new THREE.Vector3().crossVectors(X, new THREE.Vector3(0, 1, 0));
      if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1);
      Z.normalize();
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, new THREE.Vector3().crossVectors(Z, X), Z));
      m.castShadow = m.receiveShadow = true;
      group.add(m);
    };
    for (const q of slopes) {
      for (let u = Math.max(g.u0, q.a) + 12; u < g.u1 - 6; u += 24) {
        const yw = q.h(q.wall) - 4 - 3.5, ye = q.h(q.v - q.out * 3) - 4 - 3.5;
        beam(P(u, yw, q.wall), P(u, ye, q.v - q.out * 3), 3, 7); // rafter tail
      }
    }
    // outlookers: halfway up each slope and near its high edge (on a gable, also at the ridge)
    const spots = g.split
      ? slopes.flatMap((q) => (q.high ? [q.wall + (vm - q.wall) * 0.45] : [q.wall + (vm - q.wall) * 0.45, q.top + q.out * 8]).map((v) => [v, q.h])) // (none under the upper slope's lap: no wall below it)
      : [-0.6, 0, 0.6].map((f) => [vm + f * g.half, g.h]);
    const alongZ = R.ridge === 'z';
    for (const [uw, s] of [[g.u0, -1], [g.u1, 1]]) {
      // R.noBrackets: [{ end: 'west' | 'east' | 'north' | 'south', from, to }]: none over that
      // stretch of a gable end (where there is no wall under them, as over an open porch)
      const gable = uw === g.u0 ? (alongZ ? 'north' : 'west') : alongZ ? 'south' : 'east';
      for (const [v, hh] of spots) {
        if ((R.noBrackets || []).some((b) => b.end === gable && v >= b.from && v <= b.to)) continue;
        const y = hh(v) - 4 - 4;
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
  const soffit = (q) => {
    const yS = q.h(q.v) - F;
    const [xa, , za] = P(ua, 0, Math.min(q.v, q.wall)), [xb, , zb] = P(ub, 0, Math.max(q.v, q.wall));
    addBox(group, M.soffit, Math.min(xa, xb), yS - 0.5, Math.min(za, zb), Math.abs(xb - xa), 0.5, Math.abs(zb - za), { cast: false });
    return yS;
  };
  if (!R.timbers) for (const q of slopes) soffit(q); // (open eaves with exposed timbers)
  // R.boxEnds: the ends of the level soffits boxed in under the rakes: a triangle under the
  // rake's fascia, and a return from it to the gable wall at the corner of the house
  if (R.boxEnds) for (const q of slopes) {
    const yS = q.h(q.v) - F - 0.5, yW = q.h(q.wall) - F;
    for (const [u, uw] of [[ua, g.u0], [ub, g.u1]]) {
      const tri = [P(u, yS, q.v), P(u, yS, q.wall), P(u, yW, q.wall), P(u, yS + 0.5, q.v)];
      const ret = [P(uw, yS, q.wall), P(u, yS, q.wall), P(u, yW + F - 4, q.wall), P(uw, yW + F - 4, q.wall)];
      group.add(face(tri, M.fascia, across), face(ret, M.fascia, along)); // (the fascia's material shows on both sides)
    }
  }
  for (const [x, z] of R.lights || []) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.3, 20), M.canLens);
    l.position.set(x, slopes[0].h(slopes[0].v) - F - 0.6, z);
    group.add(l);
  }

  const heightAt = (x, z) => g.h(g.uv(x, z)[1]);
  // under: how far below the surface the underside of the roof is (siding and corner
  // boards stop there, so they don't show through the shingles)
  return { group, clerestory, heightAt, under: 4.5, top: g.ridgeY };
}
