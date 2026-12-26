import * as THREE from 'three';
import { freeIntervals } from './geometry.js';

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
    if (m.userData.bpEdges) {
      // the mesh gives its own outline (pairs of points in its frame)
      for (const p of m.userData.bpEdges) pts.push(new THREE.Vector3(...p));
    } else if (m.isInstancedMesh) {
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

// ---------- 2D sheets: floor plan ----------
// The floor plan is a horizontal section: everything above the cut height is clipped away
// (js/main.js), and what the cut passes through is outlined and the walls filled in.

// Faces filed by plane (the way they point and their distance, in half-inch steps), so the
// faces lying against a given one are found without searching them all.
const planeKey = (n, d) => `${dirKey(n)}|${Math.round(d * 2)}`;
function fileByPlane(tris) {
  const faces = new Map();
  for (const t of tris) {
    const k = planeKey(t.n, t.d);
    (faces.get(k) || faces.set(k, []).get(k)).push(t);
  }
  return faces;
}
// faces of other pieces lying flat against face f, facing the other way
function against(faces, f) {
  const n = f.n.clone().negate(), d = -f.d, out = [];
  for (const dd of [-0.5, 0, 0.5]) for (const t of faces.get(planeKey(n, d + dd)) || []) if (t.mesh !== f.mesh && Math.abs(t.d - d) < EPS) out.push(t);
  return out;
}

// Where the plane y = cut passes through a triangle: the segment, or null.
function slice(t, y) {
  const pts = [];
  for (let k = 0; k < 3; k++) {
    const a = t.p[k], b = t.p[(k + 1) % 3], ya = a.y - y, yb = b.y - y;
    if (ya < 0 !== yb < 0) pts.push(a.clone().lerp(b, ya / (ya - yb)));
  }
  return pts.length === 2 ? pts : null;
}

// Section lines: where the cut at height `y` passes through each mesh under root, as a
// hidden child LineSegments (userData.bpSection), drawn a hair below the cut. Where two
// solids touch (a wall and its siding, a casing on a wall, two wall panels), the cut faces
// that lie against each other are left out, so only the outline of the whole shows.
export function addSectionLines(root, { material, skip = [], y, key = 'bpSection' }) {
  root.updateMatrixWorld(true);
  const fromRoot = root.matrixWorld.clone().invert(), yc = y + 1e-3;
  const meshes = [];
  const visit = (o) => {
    if (skip.includes(o)) return;
    if (o.isMesh) meshes.push(o);
    for (const c of o.children) visit(c);
  };
  visit(root);
  const toRoot = (m) => new THREE.Matrix4().multiplyMatrices(fromRoot, m.matrixWorld);
  // every solid face that reaches across the cut, from every mesh, to find touching ones
  const all = new Map();
  for (const m of meshes) if (!m.isInstancedMesh) all.set(m, triangles(m, toRoot(m)));
  const faces = fileByPlane([...all.values()].flat().filter((t) => Math.min(...t.p.map((p) => p.y)) <= yc && Math.max(...t.p.map((p) => p.y)) >= yc));
  for (const m of meshes) {
    if (m.userData[key]) continue;
    const M = toRoot(m), back = M.clone().invert(), pts = [];
    const put = (a, b) => pts.push(a.setY(y - 0.01).applyMatrix4(back), b.setY(y - 0.01).applyMatrix4(back));
    if (m.isInstancedMesh) {
      // framing: each member's own outline
      const mt = new THREE.Matrix4();
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, mt);
        for (const t of triangles(m, M.clone().multiply(mt))) { const s = slice(t, yc); if (s) put(...s); }
      }
    } else {
      for (const t of all.get(m)) {
        const s = slice(t, yc);
        if (!s) continue;
        const cuts = against(faces, t).map((o) => insideTriangle(s[0], s[1], o)).filter(Boolean);
        for (const [t0, t1] of remaining(cuts)) put(s[0].clone().lerp(s[1], t0), s[0].clone().lerp(s[1], t1));
      }
    }
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), material);
    lines.raycast = () => {};
    lines.visible = false;
    m.userData[key] = lines;
    m.add(lines);
  }
}

// Each wall's two faces and which way its room is, by the side the room is on (`inside`).
const SIDE = {
  south: { along: 'x', into: [0, 1] }, north: { along: 'x', into: [0, -1] },
  west: { along: 'z', into: [-1, 0] }, east: { along: 'z', into: [1, 0] },
};
const DEFAULT_HEIGHT = { window: 48, door: 80 }; // as the house builder takes them

// Diagonal hatching for cut walls, in the paper colour (opaque: it hides what is below).
function hatch(paper, line) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = paper;
  x.fillRect(0, 0, 64, 64);
  x.strokeStyle = line;
  x.lineWidth = 3;
  for (const o of [-64, 0, 64]) { x.beginPath(); x.moveTo(o, 64); x.lineTo(o + 64, 0); x.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// The plan's own drawing, from the config (plan inches, in a group to add to the model):
//  • the walls where the cut passes through them, hatched (doors, and windows the cut
//    passes through, leave gaps);
//  • swing doors: the leaf drawn open square to the wall and its swing as an arc;
//  • the roof's edge (eaves and rakes) and ridge, dashed, as seen from below.
// Returns { group, caps } (caps: the hatched walls, hidden while the framing shows).
export function planDrawing(cfg, { cut, paper, line, clippingPlanes = null, roofGeometry }) {
  const group = new THREE.Group();
  group.name = 'plan drawing';
  const lineMat = new THREE.LineBasicMaterial({ color: line, toneMapped: false, clippingPlanes });
  const at = (ax, a, b) => (ax ? [a, b] : [b, a]); // along-wall / across-wall → plan x, z

  // hatched walls
  const pos = [], uv = [], y = cut - 0.05, S = 6; // hatching every 6″
  const quad = (x0, z0, x1, z1) => {
    for (const [x, z] of [[x0, z0], [x1, z1], [x1, z0], [x0, z0], [x0, z1], [x1, z1]]) { pos.push(x, y, z); uv.push(x / S, z / S); }
  };
  for (const w of cfg.walls || []) {
    const s = SIDE[w.inside];
    if (!s) continue;
    const ax = s.along === 'x', a0 = ax ? w.x0 : w.z0, len = ax ? w.x1 - w.x0 : w.z1 - w.z0;
    const [b0, b1] = ax ? [w.z0, w.z1] : [w.x0, w.x1];
    const gaps = (w.openings || []).filter((o) => {
      const bot = o.bottom ?? 0, h = o.height ?? DEFAULT_HEIGHT[o.type] ?? 80;
      return bot < cut && bot + h > cut;
    }).map((o) => [o.at, o.at + o.width]);
    for (const [p, q] of freeIntervals(len, gaps)) quad(...at(ax, a0 + p, b0), ...at(ax, a0 + q, b1));
  }
  const outline = [];
  const rect = (x0, z0, x1, z1, yy = 1) => { const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => new THREE.Vector3(x, yy, z)); for (let i = 0; i < 4; i++) outline.push(c[i], c[(i + 1) % 4]); };
  for (const fp of cfg.fireplaces || []) {
    const fb = fp.firebox, fx0 = (fp.x0 + fp.x1) / 2 - fb.width / 2, fx1 = fx0 + fb.width, fz = fp.z1 - fb.depth;
    quad(fp.x0, fp.z0, fp.x1, fz);
    quad(fp.x0, fz, fx0, fp.z1);
    quad(fx1, fz, fp.x1, fp.z1);
    rect(fp.x0, fp.z0, fp.x1, fp.z1, y + 0.02);
    rect(fx0, fz, fx1, fp.z1, y + 0.02);
    if (fp.hearth) { const hw = fp.hearth.width ?? fb.width + 24, cx = (fp.x0 + fp.x1) / 2; rect(cx - hw / 2, fp.z1, cx + hw / 2, fp.z1 + fp.hearth.depth, 2); }
  }
  if (outline.length) group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(outline), lineMat));
  const capGeo = new THREE.BufferGeometry();
  capGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  capGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const caps = new THREE.Mesh(capGeo, new THREE.MeshBasicMaterial({ map: hatch(paper, line), toneMapped: false, side: THREE.DoubleSide, clippingPlanes }));
  caps.raycast = () => {};
  group.add(caps);

  // swing doors
  const doors = [];
  for (const w of cfg.walls || []) {
    const s = SIDE[w.inside];
    if (!s) continue;
    const ax = s.along === 'x', a0 = ax ? w.x0 : w.z0;
    const inner = { south: w.z1, north: w.z0, west: w.x0, east: w.x1 }[w.inside];
    const outer = ax ? w.z0 + w.z1 - inner : w.x0 + w.x1 - inner;
    const start = ax ? 'west' : 'north';
    // a pair of doors is two leaves, hinged at each jamb
    const leaves = (w.openings || []).filter((o) => o.type === 'door').flatMap((o) => o.door === 'swing' ? [o]
      : o.door === 'pair' ? [{ ...o, width: o.width / 2, hinge: start }, { ...o, at: o.at + o.width / 2, width: o.width / 2, hinge: 'other' }] : []);
    for (const o of leaves) {
      const atStart = o.hinge === start, j = a0 + o.at;
      const pivot = at(ax, atStart ? j + 0.75 : j + o.width - 0.75, o.swing === 'out' ? outer : inner);
      const closed = at(ax, atStart ? 1 : -1, 0), open = o.swing === 'out' ? s.into.map((v) => -v) : s.into, r = o.width - 1.5;
      const p = (k, c) => new THREE.Vector3(pivot[0] + (closed[0] * c + open[0] * k) * r, 1 + (o.bottom || 0), pivot[1] + (closed[1] * c + open[1] * k) * r);
      doors.push(p(0, 0), p(1, 0)); // the leaf, open 90°
      for (let i = 0; i < 24; i++) {
        const t0 = (i / 24) * Math.PI / 2, t1 = ((i + 1) / 24) * Math.PI / 2;
        doors.push(p(Math.sin(t0), Math.cos(t0)), p(Math.sin(t1), Math.cos(t1)));
      }
    }
  }
  if (doors.length) group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(doors), lineMat));

  // pocket doors: the leaf slid into its pocket in the wall, dashed, over a clear strip through
  // the wall's hatching (hinge = the pocket's side); its edge out in the opening is in the model
  const pockets = [], clear = [], yp = cut - 0.02;
  for (const w of cfg.walls || []) {
    const sd = SIDE[w.inside];
    if (!sd) continue;
    const ax = sd.along === 'x', a0 = ax ? w.x0 : w.z0, mid = ax ? (w.z0 + w.z1) / 2 : (w.x0 + w.x1) / 2;
    for (const o of w.openings || []) {
      if (o.type !== 'door' || o.door !== 'pocket') continue;
      const j = a0 + o.at, back = o.hinge === (ax ? 'west' : 'north');
      const [p, q] = back ? [j - o.width + 6, j] : [j + o.width, j + 2 * o.width - 6];
      const c = [[p, -0.7], [q, -0.7], [q, 0.7], [p, 0.7]].map(([u, v]) => { const [x, z] = at(ax, u, mid + v); return new THREE.Vector3(x, yp, z); });
      c.forEach((v, i) => pockets.push(v, c[(i + 1) % 4]));
      const e = [[p - (back ? 1.5 : 0), -1.3], [q + (back ? 0 : 1.5), 1.3]].map(([u, v]) => at(ax, u, mid + v)), P = (a, b) => new THREE.Vector3(a, cut - 0.035, b);
      clear.push(P(...e[0]), P(...e[1]), P(e[1][0], e[0][1]), P(...e[0]), P(e[0][0], e[1][1]), P(...e[1]));
    }
  }
  if (pockets.length) {
    const strip = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints(clear), new THREE.MeshBasicMaterial({ color: paper, toneMapped: false, side: THREE.DoubleSide, clippingPlanes }));
    strip.raycast = () => {};
    group.add(strip);
    const pl = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pockets), new THREE.LineDashedMaterial({ color: line, toneMapped: false, dashSize: 3, gapSize: 2, clippingPlanes }));
    pl.computeLineDistances();
    group.add(pl);
  }

  // roof outline, dashed
  if (roofGeometry) {
    const g = roofGeometry, R = roofGeometry.roof ?? cfg.roof, O = R.overhang ?? 12, K = R.rake ?? O, yr = cut - 0.02;
    const c = [[g.u0 - K, g.v0 - (R.overhangNorth ?? O)], [g.u1 + K, g.v0 - (R.overhangNorth ?? O)], [g.u1 + K, g.v1 + (R.overhangSouth ?? O)], [g.u0 - K, g.v1 + (R.overhangSouth ?? O)]].map(([u, v]) => new THREE.Vector3(...g.P(u, yr, v)));
    const ridge = (v) => [new THREE.Vector3(...g.P(g.u0 - K, yr, v)), new THREE.Vector3(...g.P(g.u1 + K, yr, v))];
    // a split gable: the clerestory line and the upper slope's high edge instead of one ridge
    const hiTop = g.split ? g.slopes.find((q) => q.high).top : null;
    const pts = [c[0], c[1], c[1], c[2], c[2], c[3], c[3], c[0], ...ridge(g.vm), ...(g.split ? ridge(hiTop) : [])];
    const roof = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: line, toneMapped: false, dashSize: 8, gapSize: 5, clippingPlanes }));
    roof.computeLineDistances();
    group.add(roof);
  }
  for (const o of group.children) o.raycast = () => {};
  return { group, caps };
}
