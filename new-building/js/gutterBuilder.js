import * as THREE from 'three';

// Gutters and downspouts on a gable roof whose ridge runs east–west (roof.gutters, see
// rooms/gutters9.js): one gutter on each eave, falling to its east end, a mesh guard over it,
// and a downspout from there back under the eave, down the east wall and into a buried pipe.
// Heights in the config are from the finished first floor; `lift` is the height of the level
// the roof is drawn in.

// A box `w` × `d` in section along a → b ([x, y, z] each); w is its level width.
function leg(a, b, w, d, mat) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A), len = dir.length();
  dir.normalize();
  // level width: along the wall (z) for upright legs, square to the run for sloping ones
  const side = Math.hypot(dir.x, dir.z) < 0.05 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(dir.z, 0, -dir.x).normalize();
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, len + d * 0.7, d), mat);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, dir, side.clone().cross(dir)));
  m.position.copy(A.add(B).multiplyScalar(0.5));
  m.castShadow = m.receiveShadow = true;
  return m;
}

let meshTex = null;
function guardTexture() { // fine woven mesh, dark holes
  if (meshTex) return meshTex;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  x.fillStyle = '#4a4d50'; x.fillRect(0, 0, 32, 32);
  x.fillStyle = '#17181a';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) x.fillRect(i * 8 + 2, j * 8 + 2, 5, 5);
  meshTex = new THREE.CanvasTexture(c);
  meshTex.wrapS = meshTex.wrapT = THREE.RepeatWrapping;
  meshTex.repeat.set(1, 1);
  meshTex.colorSpace = THREE.SRGBColorSpace;
  meshTex.anisotropy = 8;
  return meshTex;
}

export function buildGutters(G, lift, tag) {
  const group = new THREE.Group();
  group.name = 'gutters';
  const metal = new THREE.MeshStandardMaterial({ color: G.color, roughness: 0.42, metalness: 0.25, side: THREE.DoubleSide });
  const mesh = new THREE.MeshStandardMaterial({ map: guardTexture(), roughness: 0.7, metalness: 0.3, side: THREE.DoubleSide });
  const L = G.x1 - G.x0, Y = (y) => y - lift;
  // K-style: flat back and bottom, an ogee front; [out from the fascia, down from the top]
  const K = [[0, 0], [0, -5.25], [3.9, -5.25], [4.3, -4.2], [5.2, -2.6], [5.35, -1.3], [6, -1.1], [6, 0]];
  for (const g of G.runs) {
    const top = (x) => Y(g.top - (G.fall * (x - G.x0)) / L);
    // the trough: the profile run along x, tipped to its fall
    const shape = new THREE.Shape(K.map(([d, y]) => new THREE.Vector2(d, y)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: L, bevelEnabled: false, steps: 1 });
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const d = p.getX(i), y = p.getY(i), x = G.x0 + p.getZ(i);
      p.setXYZ(i, x, top(x) + y, g.face + g.out * d);
    }
    geo.computeVertexNormals();
    const trough = new THREE.Mesh(geo, metal);
    trough.castShadow = trough.receiveShadow = true;
    group.add(tag(trough, { id: `Gutter (${g.side})`, type: 'Gutter, 6″ K-style', width: L, materials: ['gutter'], notes: G.notes.gutter }));
    // the guard: a mesh panel over the whole trough, a little higher at the back
    const v = [], uv = [];
    for (const [x, d] of [[G.x0, 0], [G.x1, 0], [G.x1, 6.1], [G.x0, 6.1]]) { v.push(x, top(x) + (d ? 0.12 : 0.5), g.face + g.out * d); uv.push((x - G.x0) / 2, d / 2); }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    gg.setIndex([0, 1, 2, 0, 2, 3]);
    gg.computeVertexNormals();
    group.add(tag(new THREE.Mesh(gg, mesh), { id: `Gutter guard (${g.side})`, type: 'Gutter guard, 6-ONE-18-GUARD', width: L, materials: ['gutterGuard'], notes: G.notes.guard }));

    // the downspout: 3″ × 4″, the 4″ side against the wall
    const ds = new THREE.Group(), pts = g.path.map(([x, y, z]) => [x, Y(y), z]);
    pts[0][1] = top(pts[0][0]) - 5;
    for (let i = 0; i + 1 < pts.length; i++) ds.add(leg(pts[i], pts[i + 1], 4, 3, metal));
    for (const [x, y, z] of g.straps) { // a band round it, back to the wall
      const b = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.25, 6), metal);
      b.position.set(x - 0.2, Y(y), z);
      ds.add(b);
    }
    group.add(tag(ds, { id: `Downspout (${g.side}-east)`, type: 'Downspout, 3″ × 4″', materials: ['gutter'], notes: G.notes.downspout }));
    // where the buried pipe comes out, at the foot of the bank, on a pad of stones
    const out = new THREE.Group(), [ox, oy, oz] = g.outlet, [fx, , fz] = g.path.at(-1);
    const dir = new THREE.Vector3(ox - fx, 0, oz - fz).normalize();
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 16, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#2b2d2f', roughness: 0.6, side: THREE.DoubleSide }));
    pipe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    pipe.position.set(ox, Y(oy + 2.6), oz);
    out.add(pipe);
    const stone = new THREE.MeshStandardMaterial({ color: '#8d8f8f', roughness: 0.95 });
    for (let i = 0; i < 26; i++) { // (fixed scatter)
      const r = 2 + ((i * 37) % 11) / 5, a = 6 + ((i * 53) % 29), s = ((i * 71) % 27) - 13;
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), stone);
      m.scale.y = 0.6;
      m.rotation.set(i, i * 2, i * 3);
      m.position.set(ox + dir.x * a - dir.z * s, Y(oy + 0.3), oz + dir.z * a + dir.x * s);
      m.castShadow = m.receiveShadow = true;
      out.add(m);
    }
    group.add(tag(out, { id: `Downspout outlet (${g.side}-east)`, type: 'Buried drain outlet, 4″', materials: ['gutterDrain'], notes: G.notes.outlet }));
  }
  return group;
}
