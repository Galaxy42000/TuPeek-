import * as THREE from 'three';
import { gableGeometry } from './roofBuilder.js';

// Wood framing, shown with the viewer's "Framing" checkbox (the drywall, siding, ceilings
// and roofing are hidden while it is on):
//  • wallFraming: studs 16″ on centre, a bottom plate (broken at doorways), a double top
//    plate, and king studs, jack studs, headers, sills and cripples around each opening.
//    Built in the wall's own frame (x along the wall, y up, wall body z ∈ [-t, 0]) and
//    added to the wall's group, so it cuts away with the wall. Where a wall closes a
//    vault, a sloped ceiling or a gable, studs carry on up to `topAt(x)` under a raked plate;
//  • roofFraming: a stick-framed gable roof: rafters 24″ on centre up to a ridge board,
//    barge rafters under the rakes, and ceiling joists across the top plates.
// Every member is one instance of a unit box, so each wall (and the roof) is a single draw.

const T = 1.5; // thickness of a 2× member
const box = new THREE.BoxGeometry(1, 1, 1);
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
const mtx = new THREE.Matrix4();

// Collects members: each runs from a to b (centreline), `w` thick along n and `h` deep
// along n × (b − a).
class Members {
  constructor() { this.list = []; }
  add(a, b, n, w, h) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const len = A.distanceTo(B);
    if (len < 0.3) return;
    X.subVectors(B, A).divideScalar(len);
    Z.set(...n).normalize();
    Y.crossVectors(Z, X).normalize();
    Z.crossVectors(X, Y);
    mtx.makeBasis(X.clone().multiplyScalar(len), Y.clone().multiplyScalar(h), Z.clone().multiplyScalar(w));
    mtx.setPosition(A.add(B).multiplyScalar(0.5));
    this.list.push(mtx.clone());
  }
  mesh(mat, name) {
    const m = new THREE.InstancedMesh(box, mat, this.list.length);
    this.list.forEach((x, i) => m.setMatrixAt(i, x));
    m.computeBoundingSphere();
    m.castShadow = m.receiveShadow = true;
    m.name = name;
    return m;
  }
}

// a mesh of members listed as [from, to, n, w, h] (see Members.add)
export function memberMesh(mat, list, name) {
  const fm = new Members();
  for (const m of list) fm.add(...m);
  return fm.mesh(mat, name);
}

export function framingMaterial() {
  return new THREE.MeshStandardMaterial({ color: '#d9b98a', roughness: 0.85 });
}

// ops: the wall's openings ({start, width, bottom, height, type}); topAt(x): height of the
// framing's top along the wall (H, or higher under a rake).
// ridge: { a, b, y } a ridge beam crossing the wall's rake between a and b, its underside at y.
export function wallFraming(mat, L, t, H, allOps, topAt, cuts = [], ridge = null) {
  // openings wholly above the top plate (screens up in a gable) are framed with the rake below
  const high = topAt ? allOps.filter((o) => o.bottom >= H - 0.01) : [], ops = allOps.filter((o) => !high.includes(o));
  const fm = new Members();
  const d = t >= 5.5 ? 5.5 : Math.min(3.5, t), zc = -t / 2;
  const up = [0, 1, 0], along = [1, 0, 0], across = [0, 0, 1];
  const stud = (x, y0, y1) => y1 - y0 > 0.3 && fm.add([x, y0, zc], [x, y1, zc], along, T, d); // x = stud centre
  const flat = (x0, x1, y) => x1 - x0 > 0.3 && fm.add([x0, y, zc], [x1, y, zc], up, T, d); // plate, y = its centre
  const plateTop = H - 2 * T;

  // Steel beams: one running along inside the wall replaces the top plates, sitting on a
  // single plate with a doubled post under each end (as under BEAM-1 in the photo); one
  // crossing the wall rests on a doubled post, with short studs above it.
  const beamAlong = (x) => cuts.find((c) => c.along && x > c.a - T / 2 && x < c.b + T / 2);
  const beamAcross = (x) => cuts.find((c) => !c.along && x > c.a - T && x < c.b + T);
  const topOf = (x) => { const c = beamAlong(x); return c ? c.y0 - T : plateTop; };
  const tall = (x, y0, y1 = topOf(x)) => {
    const c = beamAcross(x);
    if (!c) return stud(x, y0, y1);
    stud(x, y0, Math.min(y1, c.y0));
    if (c.y1 + 1 < y1) stud(x, c.y1, y1);
  };

  // rough openings: 3″ of king + jack stud either side
  // an opening that runs up into the top plates of a gable wall (a tall gable window) breaks
  // them: its header sits over it, in the gable, and the studs beside it run up to the rake
  const rough = ops.filter((o) => o.type !== 'opening' || o.height < H - 6).map((o) => {
    const over = o.bottom + o.height, rakeLow = topAt ? Math.min(topAt(o.start), topAt(o.start + o.width)) - T : 0;
    if (over > plateTop - 1 && rakeLow > over + 7.25) {
      const hh = Math.min(o.width > 48 ? 11.25 : 7.25, rakeLow - over), j = o.width >= 72 ? 2 : 1;
      return { ...o, j, top: over + hh, a: Math.max(0, o.start - (1 + j) * T), b: Math.min(L, o.start + o.width + (1 + j) * T), head: over, hh, raised: true };
    }
    const top = topOf(o.start + o.width / 2);
    const head = Math.min(o.bottom + o.height, top - 1);
    // an opening that reaches the beam above it needs no header (the beam is its header)
    const hh = top - (o.bottom + o.height) < 1 ? 0 : Math.min(o.width > 48 ? 11.25 : 7.25, top - head);
    const j = o.width >= 72 ? 2 : 1; // jack studs each side (doubled under a wide header, as at the slider)
    return { ...o, j, top, a: Math.max(0, o.start - (1 + j) * T), b: Math.min(L, o.start + o.width + (1 + j) * T), head: hh ? head : top, hh };
  });
  // cased openings without a door get the same framing (they are rough openings too)
  const inOpening = (x) => rough.find((o) => x > o.a - T / 2 && x < o.b + T / 2);

  // bottom plate, broken at doorways
  let x0 = 0;
  for (const o of [...rough].filter((o) => o.bottom === 0).sort((p, q) => p.a - q.a)) {
    flat(x0, o.a + (1 + o.j) * T, T / 2);
    x0 = o.b - (1 + o.j) * T;
  }
  flat(x0, L, T / 2);
  const raised = rough.filter((o) => o.raised).sort((p, q) => p.a - q.a);
  // under the ridge beam: a tripled stud from the floor (or a header) up to it
  const post = ridge && 3 * T, px = ridge && (ridge.a + ridge.b) / 2, atPost = (x) => ridge && Math.abs(x - px) < (post + T) / 2 - 0.01;
  const plates = (a, b, y) => { for (const o of raised) if (o.a < b && o.b > a) { flat(a, o.a, y); a = o.b; } flat(a, b, y); };
  // double top plate, broken where a beam runs along the wall (a single plate under it)
  let p0 = 0;
  for (const c of cuts.filter((c) => c.along).sort((p, q) => p.a - q.a)) {
    flat(p0, c.a, H - 1.5 * T);
    flat(p0, c.a, H - T / 2);
    // under the beam, except over an opening that runs up to it
    let u0 = c.a;
    for (const o of rough.filter((o) => !o.hh && o.a < c.b && o.b > c.a).sort((p, q) => p.a - q.a)) {
      flat(u0, o.a + (1 + o.j) * T, c.y0 - T / 2);
      u0 = o.b - (1 + o.j) * T;
    }
    flat(u0, c.b, c.y0 - T / 2);
    for (const x of [c.a + T / 2, c.a + 1.5 * T, c.b - T / 2, c.b - 1.5 * T]) if (x > T && x < L - T && !inOpening(x)) stud(x, T, c.y0 - T);
    p0 = c.b;
  }
  plates(p0, L, H - 1.5 * T);
  plates(p0, L, H - T / 2);
  // doubled post under a beam crossing the wall
  for (const c of cuts.filter((c) => !c.along)) {
    stud(c.a + T / 2, T, c.y0);
    stud(c.b - T / 2, T, c.y0);
    if (c.y1 + 1 < plateTop) for (const x of [c.a + T / 2, c.b - T / 2]) stud(x, c.y1, plateTop);
  }

  // common studs: both ends, then 16″ on centre
  const xs = [T / 2, L - T / 2];
  for (let x = 16; x < L - T; x += 16) xs.push(x);
  for (const x of xs) {
    const o = inOpening(x);
    if (!o) { if (!atPost(x)) tall(x, T); } else {
      // cripples above the header and below the sill
      if (x > o.a + (1 + o.j) * T && x < o.b - (1 + o.j) * T) {
        if (o.hh) tall(x, o.head + o.hh, o.top);
        if (o.bottom > 4 * T) stud(x, T, o.bottom - T);
      }
    }
  }
  if (ridge && !inOpening(px)) fm.add([px, T, zc], [px, plateTop, zc], along, post, d);
  for (const o of rough) {
    // king studs full height, jack studs up to the header
    for (const x of [o.a + T / 2, o.b - T / 2]) if (o.raised) stud(x, T, topAt(x) - T); else tall(x, T);
    for (let k = 1; k <= o.j; k++) {
      stud(o.a + (k + 0.5) * T, o.bottom === 0 ? 0 : T, o.head);
      stud(o.b - (k + 0.5) * T, o.bottom === 0 ? 0 : T, o.head);
    }
    // header (on edge, the full wall thickness) and the rough sill under a window
    if (o.hh) fm.add([o.a + T, o.head + o.hh / 2, zc], [o.b - T, o.head + o.hh / 2, zc], across, d, o.hh);
    // (a door up a step: laid flat, one on another, from the plate up)
    if (o.bottom > 4 * T) flat(o.a + (1 + o.j) * T, o.b - (1 + o.j) * T, o.bottom - T / 2);
    else for (let y = T; y + T <= o.bottom + 0.01; y += T) flat(o.a + (1 + o.j) * T, o.b - (1 + o.j) * T, y + T / 2);
  }

  // above the top plate: gable / rake studs up to topAt, under a sloped plate
  if (topAt) {
    const pts = [];
    for (const x of [...new Set([0, ...xs, L])].sort((p, q) => p - q)) pts.push([x, topAt(x)]);
    // corners of the rake (where the slope changes) need a plate joint too
    for (let i = 1; i < 200; i++) {
      const x = (L * i) / 200, y = topAt(x), [pa, pb] = [topAt(x - L / 200), topAt(x + L / 200)];
      if (Math.abs(pa + pb - 2 * y) > 0.05) pts.push([x, y]);
    }
    pts.sort((p, q) => p[0] - q[0]);
    if (pts.some(([, y]) => y > H + 4)) {
      const holes = high.map((o) => {
        const p = o.points ?? [[o.start, o.bottom], [o.start + o.width, o.bottom], [o.start + o.width, o.bottom + o.height], [o.start, o.bottom + o.height]];
        return { p, edges: p.map((q, i) => [q, p[(i + 1) % p.length]]), cx: p.reduce((s, q) => s + q[0], 0) / p.length, cy: p.reduce((s, q) => s + q[1], 0) / p.length };
      });
      // what a hole takes out of an upright `w` wide at x: [from, to], or null
      const taken = (h, x, w) => {
        let lo = 1e9, hi = -1e9;
        for (let i = 0; i <= 4; i++) {
          const u = x + (i / 4 - 0.5) * (w - 0.1);
          for (const [[xa, ya], [xb, yb]] of h.edges) if (Math.abs(xb - xa) > 0.01 && u >= Math.min(xa, xb) && u <= Math.max(xa, xb)) { const y = ya + ((yb - ya) * (u - xa)) / (xb - xa); lo = Math.min(lo, y); hi = Math.max(hi, y); }
        }
        return hi >= lo ? [lo - T, hi + T * 1.2] : null; // (clear of the members along its edges)
      };
      // an upright from the top plate to the raked plate (or the ridge beam), stopping either
      // side of the openings it meets
      const upright = (x, w = T) => {
        const y = topAt(Math.min(L, Math.max(0, x)));
        if (y <= H + 3) return;
        const r = raised.find((o) => x > o.a && x < o.b); // (over a tall window: from its header)
        let segs = [[r ? r.head + r.hh : H, ridge && x + w / 2 > ridge.a && x - w / 2 < ridge.b ? Math.min(ridge.y, y - T) : y - T]];
        for (const h of holes) { const c = taken(h, x, w); if (c) segs = segs.flatMap(([a, b]) => [[a, Math.min(b, c[0])], [Math.max(a, c[1]), b]]); }
        for (const [a, b] of segs) if (b - a > 0.3) fm.add([x, a, zc], [x, b, zc], along, w, d);
      };
      // the openings' own frames: a stud at each upright edge, and 2×s along the sill and the
      // sloped head; a solid post fills the gap between two openings side by side
      const kings = [];
      for (const h of holes) for (const [[xa, ya], [xb, yb]] of h.edges) {
        if (Math.abs(xb - xa) < 0.01) { kings.push(xa + (xa > h.cx ? T / 2 : -T / 2)); continue; }
        const [p, q] = xa < xb ? [[xa, ya], [xb, yb]] : [[xb, yb], [xa, ya]], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const dir = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], up1 = (p[1] + q[1]) / 2 > h.cy ? 1 : -1, n = [-dir[1] * up1, dir[0] * up1];
        const past = (x) => (h.edges.some(([a, b]) => Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[0] - x) < 0.01) ? 0 : 1.5); // (a little past a pointed corner)
        const at = (e, s, x) => [e[0] + n[0] * (T / 2) + dir[0] * s * past(x), e[1] + n[1] * (T / 2) + dir[1] * s * past(x), zc];
        fm.add(at(p, -1, p[0]), at(q, 1, q[0]), [n[0], n[1], 0], T, d);
      }
      kings.sort((p, q) => p - q);
      kings.forEach((x, i) => {
        upright(x);
        const w = kings[i + 1] - x - T;
        if (w > 0.2 && w < 6 && !holes.some((h) => taken(h, (x + kings[i + 1]) / 2, w))) upright((x + kings[i + 1]) / 2, w);
      });
      const posted = (x) => kings.some((k, i) => Math.abs(k - x) < T || (kings[i + 1] - k < 8 && x > k && x < kings[i + 1]));
      const byKing = (x) => raised.some((o) => Math.abs(x - o.a - T / 2) < T || Math.abs(x - o.b + T / 2) < T);
      for (const x of xs) if (!posted(x) && !byKing(x) && !atPost(x)) upright(x);
      if (ridge && !posted(px)) upright(px, post);
      for (let i = 0; i + 1 < pts.length; i++) {
        const [xa, ya] = pts[i], [xb, yb] = pts[i + 1];
        if (Math.max(ya, yb) > H + 3) fm.add([xa, Math.max(ya, H + T) - T / 2, zc], [xb, Math.max(yb, H + T) - T / 2, zc], rakeNormal(xa, ya, xb, yb), T, d);
      }
    }
  }
  const m = fm.mesh(mat, 'wall framing');
  m.userData.openings = allOps; // (to check nothing crosses them)
  return m;
}

// A concrete block (CMU) wall, shown by the Framing checkbox in place of studs: 8 × 8 × 16
// blocks (15⅝ × 7⅝ × the wall's thickness, ⅜″ mortar joints) in running bond on 8″
// courses from the footing (below `grade`) up to H, then up the gable under topAt(x)
// with the blocks cut to the slope. Openings are left out of the coursing and get a
// lintel over them, 8″ deep (16″ over a wide opening), bearing 8″ each side.
// Same frame and calling convention as wallFraming; one instanced mesh per wall.
export function blockFraming(mat, L, t, H, ops, topAt, grade = 0) {
  const fm = new Members();
  const J = 0.375, zc = -t / 2, up = [0, 1, 0], C = 8;
  const block = (x0, x1, y0, y1) => {
    // mortar joints: inside ends and the top of each block (not at the ends of the wall)
    const a = x0 > 0.01 ? x0 + J / 2 : x0, b = x1 < L - 0.01 ? x1 - J / 2 : x1;
    if (b - a > 0.3 && y1 - y0 > J + 0.3) fm.add([a, (y0 + y1 - J) / 2, zc], [b, (y0 + y1 - J) / 2, zc], up, y1 - y0 - J, t);
  };
  const lintels = ops.map((o) => {
    const y = Math.ceil((o.bottom + o.height) / C - 0.01) * C, h = Math.min(o.width > 96 ? 2 * C : C, topAt ? 1e4 : Math.max(C, H - y));
    return { a: Math.max(0, o.start - C), b: Math.min(L, o.start + o.width + C), y, h };
  });
  for (const l of lintels) fm.add([l.a, l.y + (l.h - J) / 2, zc], [l.b, l.y + (l.h - J) / 2, zc], up, l.h - J, t);
  const top = (x) => (topAt ? Math.max(H, topAt(Math.min(L, Math.max(0, x)))) : H);
  let peak = H;
  if (topAt) for (let i = 0; i <= 64; i++) peak = Math.max(peak, top((L * i) / 64));
  for (let y = Math.floor(grade / C) * C, row = 0; y < peak - 0.5; y += C, row++) {
    // what this course leaves out: openings it passes through, lintels it meets
    const gaps = [
      ...ops.filter((o) => o.bottom < y + C - 0.01 && o.bottom + o.height > y + 0.01).map((o) => [o.start, o.start + o.width]),
      ...lintels.filter((l) => l.y < y + C - 0.01 && l.y + l.h > y + 0.01).map((l) => [l.a, l.b]),
    ];
    for (let x = row % 2 ? -C : 0; x < L; x += 2 * C) {
      let segs = [[Math.max(0, x), Math.min(L, x + 2 * C)]];
      for (const [g0, g1] of gaps) segs = segs.flatMap(([a, b]) => (g1 <= a || g0 >= b ? [[a, b]] : [[a, Math.min(b, g0)], [Math.max(a, g1), b]].filter(([p, q]) => q - p > 0.3)));
      for (const [a, b] of segs) {
        const y1 = y + C <= H ? y + C : Math.min(y + C, top(a), top(b));
        if (y1 - y > 1) block(a, b, y, y1);
      }
    }
  }
  return fm.mesh(mat, 'block wall');
}

// A short 2×8 wall standing on the block, from y0 up to y1: a treated sill, studs at 16″ and a
// double top plate, its outside face flush with the block's (z = back).
export function blockTopFraming(mat, L, y0, y1, back) {
  const fm = new Members(), d = 7.25, zc = back + d / 2, up = [0, 1, 0];
  for (const y of [y0 + T / 2, y1 - T / 2, y1 - 1.5 * T]) fm.add([0, y, zc], [L, y, zc], up, T, d);
  const xs = [];
  for (let x = T / 2; x < L - T; x += 16) xs.push(x);
  for (const x of [...xs, L - T / 2]) fm.add([x, y0 + T, zc], [x, y1 - 2 * T, zc], [1, 0, 0], T, d);
  return fm.mesh(mat, 'framing on the block');
}

// Floor joists for the second floor (spec, plan inches, world heights):
//  { x0, x1: the inside faces of the end walls (first and last joist go 1½″ in),
//    z0, z1: the joist ends (the faces of the ledgers they hang from), top: top of the joists,
//    depth, spacing (on centre), ledger: true for a 2× ledger on each bearing wall }
// Joists run north–south (z). Where a hole (stairwell) cuts them, the joists either side
// are trimmers (`plies` thick) and headers (`plies` thick) frame its cut edges; the cut
// joists become tail joists between a header and the wall.
export function floorFraming(mat, spec, holes = []) {
  const fm = new Members();
  const { x0, x1, z0, z1, top, depth: d, spacing: sp } = spec;
  const yc = top - d / 2, X = [1, 0, 0], Z = [0, 0, 1];
  const joist = (x, za, zb) => zb - za > 1 && fm.add([x, yc, za], [x, yc, zb], X, T, d);
  const near = (a, b) => Math.abs(a - b) < 2;
  const framed = holes.map((h) => {
    // headers on a long cut (an east–west stair) carry the tails from the far wall: tripled,
    // and the trimmers that carry them quadrupled; a short cut: both doubled (STRUCTURE.md)
    const long = h.x1 - h.x0 > 72;
    const plies = long ? 3 : 2, tplies = long ? 4 : 2, tw = tplies * T;
    return { ...h, plies, tplies, tx0: h.x0 - tw, tx1: h.x1 + tw, north: !near(h.z0, z0), south: !near(h.z1, z1) };
  });
  // common joists, cut where they cross a hole (tails between its headers and the walls)
  for (let x = x0 + T / 2; x <= x1 - T / 2 + 0.01; x += sp) {
    const xx = Math.min(x, x1 - T / 2);
    const cut = framed.filter((h) => xx > h.tx0 - T / 2 && xx < h.tx1 + T / 2);
    if (!cut.length) { joist(xx, z0, z1); continue; }
    for (const h of cut) {
      if (xx < h.x0 - T / 2 || xx > h.x1 + T / 2) continue; // (where the trimmers go)
      joist(xx, z0, h.z0 - (h.north ? h.plies * T : 0));
      joist(xx, h.z1 + (h.south ? h.plies * T : 0), z1);
    }
  }
  if (Math.abs((x1 - x0 - T) % sp) > 0.01) joist(x1 - T / 2, z0, z1); // the last joist
  for (const h of framed) {
    for (let k = 0; k < h.tplies; k++) {
      joist(h.x0 - T * (k + 0.5), z0, z1); // trimmers, full length
      joist(h.x1 + T * (k + 0.5), z0, z1);
    }
    for (let k = 0; k < h.plies; k++) {
      // headers across the cut ends, between the trimmers
      if (h.north) fm.add([h.x0, yc, h.z0 - T * (k + 0.5)], [h.x1, yc, h.z0 - T * (k + 0.5)], Z, T, d);
      if (h.south) fm.add([h.x0, yc, h.z1 + T * (k + 0.5)], [h.x1, yc, h.z1 + T * (k + 0.5)], Z, T, d);
    }
  }
  if (spec.ledger) for (const z of [z0 - T / 2, z1 + T / 2]) fm.add([x0, yc, z], [x1, yc, z], Z, T, d); // ledgers on the block
  return fm.mesh(mat, 'floor framing');
}

// A short gable wall standing on a beam or a wall top and closing the end of a vault (as
// over BEAM-2 in the photo): a plate along x at `base`, studs 16″ on centre up to the
// raked plate under topAt(x), which is straight between the breakpoints xs. The wall
// body runs from z0 to z0 + t.
export function gableFraming(mat, xs, base, z0, t, topAt) {
  const fm = new Members();
  const d = Math.min(3.5, t), zc = z0 + t / 2, x0 = xs[0], x1 = xs[xs.length - 1];
  fm.add([x0, base + T / 2, zc], [x1, base + T / 2, zc], [0, 1, 0], T, d);
  const studs = [];
  for (let x = x0 + T / 2; x < x1 - T / 2; x += 16) studs.push(x);
  studs.push(x1 - T / 2);
  for (const x of studs) if (topAt(x) - T > base + T + 0.3) fm.add([x, base + T, zc], [x, topAt(x) - T, zc], [1, 0, 0], T, d);
  for (let i = 0; i + 1 < xs.length; i++) {
    const xa = xs[i], xb = xs[i + 1], ya = topAt(xa), yb = topAt(xb);
    const nrm = rakeNormal(xa, ya, xb, yb);
    fm.add([xa, ya - T / 2, zc], [xb, yb - T / 2, zc], [nrm[0], nrm[1], 0], T, d);
  }
  return fm.mesh(mat, 'gable framing');
}

// A raked plate lies flat on the studs: its thickness is perpendicular to the slope,
// in the wall's plane.
function rakeNormal(xa, ya, xb, yb) {
  const len = Math.hypot(xb - xa, yb - ya) || 1;
  return [-(yb - ya) / len, (xb - xa) / len, 0];
}

// Rafters, ridge board and ceiling joists for the gable roof (see roofBuilder for its
// shape): 2×6 common rafters 24″ on centre from the eaves up to the ridge board, a barge
// rafter under each rake overhang, and 2×6 ceiling joists across the top plates.
const LD = 3.5; // a 2×4 on edge
export function roofFraming(cfg, mat) {
  const R = cfg.roof, H = cfg.height;
  const fm = new Members();
  const g = gableGeometry(R);
  const O = R.overhang ?? 12, K = R.rake ?? O;
  const rd = R.rafterDepth ?? 5.5, c = 0.75 + rd / 2 + 0.6; // rafter centre below the roof surface
  const n = [g.along[0], 0, g.along[1]], across = [g.across[0], 0, g.across[1]];
  const us = [];
  for (let u = g.u0 + T / 2; u < g.u1 - T / 2; u += R.rafterSpacing ?? 24) us.push(u);
  us.push(g.u1 - T / 2);
  // (with ladder framing the rafters on the gable walls sit 3½″ lower, for the 2×4s to cross)
  const low = (u, sec) => (R.ladder && (Math.abs(u - g.u0 - T / 2) < 0.01 || Math.abs(u - g.u1 + T / 2) < 0.01) ? [c + (LD / 2) * sec, rd - LD] : [c, rd]);
  const rafters = (u) => {
    if (g.split) {
      // split gable: each slope's rafters run from its eave to its own high edge (the lower
      // slope to the clerestory wall, the upper one on past it, over the lower roof)
      for (const q of g.slopes) {
        const open = (R.open || []).find((o) => o.side === (q.out < 0 ? (R.ridge === 'z' ? 'west' : 'north') : R.ridge === 'z' ? 'east' : 'south'));
        if (open && u < open.to) continue; // (no roof there: a pergola)
        const ve = q.wall + q.out * (q.out < 0 ? R.overhangNorth ?? O : R.overhangSouth ?? O), vt = q.high ? q.top : g.vm + q.out * 2.75;
        const [cc, dd] = low(u, Math.hypot(1, (q.h(vt) - q.h(ve)) / (vt - ve)));
        fm.add(g.P(u, q.h(ve) - cc, ve), g.P(u, q.h(vt) - cc, vt), n, T, dd);
      }
      return;
    }
    for (const [ve, s] of [[g.v0 - O, -1], [g.v1 + O, 1]]) { const [cc, dd] = low(u, Math.hypot(1, (g.ridgeY - g.h(ve)) / (g.vm - ve))); fm.add(g.P(u, g.h(ve) - cc, ve), g.P(u, g.ridgeY - cc, g.vm + (s * T) / 2), n, T, dd); }
  };
  for (const u of us) {
    rafters(u);
    if (!cfg.ceilingFollowsRoof) fm.add(g.P(u, H + 2.75, g.v0), g.P(u, H + 2.75, g.v1), n, T, 5.5); // ceiling joist (none under a vaulted ceiling)
  }
  rafters(g.u0 - K + T / 2); // barge rafters under the rakes
  rafters(g.u1 + K - T / 2);
  // ladder framing (R.ladder: its spacing up the slope): 2×4s on edge from the first rafter
  // inside, over the lowered rafter on the gable wall, out to the barge rafter
  if (R.ladder) for (const q of g.slopes) {
    const open = (R.open || []).find((o) => o.side === (q.out < 0 ? (R.ridge === 'z' ? 'west' : 'north') : R.ridge === 'z' ? 'east' : 'south'));
    const ve = q.wall + q.out * (q.out < 0 ? R.overhangNorth ?? O : R.overhangSouth ?? O), vt = g.split && q.high ? q.top : g.vm + q.out * 2.75;
    const dir = Math.sign(vt - ve), pl = Math.abs(q.h(vt) - q.h(ve)) / Math.abs(vt - ve), sec = Math.hypot(1, pl), off = c - (rd / 2) * sec + (LD / 2) * sec;
    const p0 = g.P(0, q.h(ve), ve), p1 = g.P(0, q.h(vt), vt), up = [0, 1, 2].map((i) => p1[i] - p0[i]);
    const inner = us.filter((u) => u < g.u1 - T / 2 - 8);
    for (const [a, b, west] of [[g.u0 - K + T, us[1] - T / 2, true], [inner[inner.length - 1] + T / 2, g.u1 + K - T, false]]) {
      if (open && west && g.u0 < open.to) continue;
      for (let s = T / 2; s < Math.abs(vt - ve) * sec - T / 2; s += R.ladder) { const v = ve + (dir * s) / sec; fm.add(g.P(a, q.h(v) - off, v), g.P(b, q.h(v) - off, v), up, T, LD); }
    }
  }
  // split gable: a beam under the clerestory wall (carrying it, the top of the lower slope
  // and the upper slope's rafters, which rest on the wall's top plate)
  if (g.split) {
    const bd = R.ridgeBeam?.depth ?? 12, yb = g.lowTop - (cfg.roofDepth ?? 12) - bd / 2;
    fm.add(g.P(g.u0, yb, g.vm), g.P(g.u1, yb, g.vm), across, R.ridgeBeam?.width ?? 5.125, bd);
    const hi = g.slopes.find((q) => q.high), yt = hi.h(g.vm) - c - rd / 2 - T / 2;
    fm.add(g.P(g.u0, yt, g.vm), g.P(g.u1, yt, g.vm), [0, 1, 0], T, 5.5); // top plate of the clerestory wall
    for (let u = g.u0 + T / 2; u <= g.u1; u += 16) fm.add(g.P(Math.min(u, g.u1 - T / 2), yb + bd / 2, g.vm), g.P(Math.min(u, g.u1 - T / 2), yt - T / 2, g.vm), across, T, 5.5); // its studs (between the windows)
    return fm.mesh(mat, 'roof framing');
  }
  // ridge: a board, or with a vaulted ceiling (no ceiling joists to tie the rafters) a
  // structural ridge beam the rafters hang from
  if (cfg.ceilingFollowsRoof || R.ridgeBeam) fm.add(g.P(g.u0 - K, g.ridgeY - c - (R.ridgeBeam?.depth ?? 12) / 2 + rd / 2, g.vm), g.P(g.u1 + K, g.ridgeY - c - (R.ridgeBeam?.depth ?? 12) / 2 + rd / 2, g.vm), across, R.ridgeBeam?.width ?? 5.125, R.ridgeBeam?.depth ?? 12);
  else fm.add(g.P(g.u0 - K, g.ridgeY - c, g.vm), g.P(g.u1 + K, g.ridgeY - c, g.vm), across, T, rd + 2); // ridge board
  return fm.mesh(mat, 'roof framing');
}
