import * as THREE from 'three';

// Edge lines for the Blueprint view (see applyBlueprint in js/main.js).
//
// Each mesh gets a child LineSegments holding its edges: where two of its faces meet at
// more than `angle` degrees. Many surfaces are built from several boxes side by side (a
// wall with a door is a box each side of it and one above it; the siding is cut the same
// way, with the gable above it), so a plain edge drawing would show a seam wherever two
// boxes touch. Those edges are dropped: an edge is left out where one of its two faces is
// pressed flat against a face of another piece of the same object (same owner: the nearest
// parent that is clickable). Pieces of different objects keep their outlines, so a door
// casing still shows against its wall.

const EPS = 0.05; // inches: how close faces must be to count as touching

const tmp = new THREE.Vector3();
const vec = (pos, i, m) => new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m);

// triangles of a mesh, in `space` (the model's own inches)
function triangles(mesh, toSpace) {
  const g = mesh.geometry, pos = g.attributes.position, idx = g.index;
  const n = idx ? idx.count : pos.count, out = [];
  for (let i = 0; i + 2 < n; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => vec(pos, idx ? idx.getX(i + k) : i + k, toSpace));
    const nrm = new THREE.Vector3().subVectors(b, a).cross(tmp.subVectors(c, a));
    const area = nrm.length();
    if (area < 1e-6) continue;
    nrm.divideScalar(area);
    out.push({ p: [a, b, c], n: nrm, d: nrm.dot(a), mesh });
  }
  return out;
}

const owner = (o, root) => {
  for (let p = o; p && p !== root; p = p.parent) if (p.userData.info) return p;
  return root;
};
const dirKey = (n) => n.toArray().map((v) => Math.round(v * 50)).join();

// The part of segment a→b (t in 0..1) lying on triangle tri, which shares its plane.
function insideTriangle(a, b, tri) {
  let t0 = 0, t1 = 1;
  const ab = new THREE.Vector3().subVectors(b, a);
  for (let k = 0; k < 3; k++) {
    const p = tri.p[k], q = tri.p[(k + 1) % 3];
    const inward = new THREE.Vector3().crossVectors(tri.n, new THREE.Vector3().subVectors(q, p)).normalize();
    // s(t) = (a + t·ab − p) · inward ≥ −EPS
    const s0 = new THREE.Vector3().subVectors(a, p).dot(inward) + EPS, ds = ab.dot(inward);
    if (Math.abs(ds) < 1e-9) { if (s0 < 0) return null; continue; }
    const t = -s0 / ds;
    if (ds > 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
    if (t1 - t0 < 1e-6) return null;
  }
  return [t0, t1];
}

// what is left of [0, 1] once the given intervals are taken out
function remaining(cuts) {
  cuts.sort((x, y) => x[0] - y[0]);
  const keep = [];
  let at = 0;
  for (const [c0, c1] of cuts) {
    if (c0 > at + 1e-4) keep.push([at, c0]);
    at = Math.max(at, c1);
  }
  if (at < 1 - 1e-4) keep.push([at, 1]);
  return keep;
}

// Adds blueprint edge lines (hidden until shown) to every mesh under root that has none,
// except inside the `skip` groups. Returns how many meshes got lines.
export function addBlueprintLines(root, { material, skip = [], angle = 20 } = {}) {
  root.updateMatrixWorld(true);
  const fromRoot = root.matrixWorld.clone().invert();
  const meshes = [];
  const visit = (o) => {
    if (skip.includes(o)) return;
    if (o.isMesh && !o.userData.bpLines) meshes.push(o);
    for (const c of o.children) visit(c);
  };
  visit(root);

  // every face, filed by owner and the way it points, to find faces pressed together
  const info = new Map(), faces = new Map();
  for (const m of meshes) {
    if (m.isInstancedMesh) continue;
    const toRoot = new THREE.Matrix4().multiplyMatrices(fromRoot, m.matrixWorld);
    const tris = triangles(m, toRoot), own = owner(m, root);
    info.set(m, { tris, toRoot, own });
    for (const t of tris) {
      const k = `${own.id}|${dirKey(t.n)}`;
      (faces.get(k) || faces.set(k, []).get(k)).push(t);
    }
  }

  const cosLimit = Math.cos(THREE.MathUtils.degToRad(angle));
  for (const m of meshes) {
    const pts = [];
    if (m.isInstancedMesh) {
      // framing: every copy of the member's edges, no seam check
      const e = new THREE.EdgesGeometry(m.geometry, angle), src = e.attributes.position, mt = new THREE.Matrix4();
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, mt);
        for (let j = 0; j < src.count; j++) pts.push(vec(src, j, mt));
      }
      e.dispose();
    } else {
      const { tris, toRoot, own } = info.get(m);
      // edges and the faces on each side of them
      const edges = new Map();
      const key = (v) => v.toArray().map((x) => Math.round(x * 1000)).join();
      for (const t of tris) {
        for (let k = 0; k < 3; k++) {
          const a = t.p[k], b = t.p[(k + 1) % 3], ka = key(a), kb = key(b);
          const ek = ka < kb ? `${ka}/${kb}` : `${kb}/${ka}`;
          const e = edges.get(ek) || edges.set(ek, { a, b, faces: [] }).get(ek);
          e.faces.push(t);
        }
      }
      const back = toRoot.clone().invert();
      for (const { a, b, faces: fs } of edges.values()) {
        if (fs.length === 2 && fs[0].n.dot(fs[1].n) > cosLimit) continue; // flat or smooth: no edge
        // parts of the edge where a face of this piece lies against another piece of the same object
        const cuts = [];
        for (const f of fs) {
          for (const t of faces.get(`${own.id}|${dirKey(tmp.copy(f.n).negate())}`) || []) {
            if (t.mesh === m || Math.abs(t.d + f.d) > EPS) continue;
            const r = insideTriangle(a, b, t);
            if (r) cuts.push(r);
          }
        }
        for (const [t0, t1] of remaining(cuts)) {
          pts.push(a.clone().lerp(b, t0).applyMatrix4(back), a.clone().lerp(b, t1).applyMatrix4(back));
        }
      }
    }
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), material);
    lines.raycast = () => {}; // clicks go to the mesh
    lines.visible = false;
    m.userData.bpLines = lines;
    m.add(lines);
  }
  return meshes.length;
}
