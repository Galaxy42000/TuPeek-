import * as THREE from 'three';
import { addBox } from './geometry.js';
import { framingMaterial, memberMesh } from './framingBuilder.js';
import { speckleTexture } from './materials.js';
import { fmtIn, fmtFtIn } from './units.js';

// A raised first floor over an existing slab (see `crawl` in rooms/building11.js): the slab,
// and on it a post-and-beam floor. All heights are from the finished first floor (0):
//  crawl: {
//    slab: top of the slab (negative), slabT: its thickness,
//    x0, x1, z0, z1: the inside faces of the block walls,
//    deck: finish floor + subfloor (down to the top of the joists),
//    joist: { depth, spacing, first (centreline of the first common joist), extra: [x, …] },
//    girders: [z, …] (centrelines, flush with the joists), girder: { width, depth },
//    posts: { xs: [x, …], size, pier (square), pierH, extra: [[x, z], …] (single posts under point loads) },
//    hatch: { x0, z0, x1, z1 } (clear opening in the floor framing), openings: [the same, …] (more of them),
//    drop: { x, z, size } (opening cut in the slab for the sewer connection),
//    notes: { slab, joists, girders, posts, ledger, drop } }
// Joists run north–south, girders east–west.
const T = 1.5;

export function buildCrawl(root, c, tag) {
  const g = new THREE.Group();
  g.name = 'crawl space';
  root.add(g);
  const wood = framingMaterial(), treated = new THREE.MeshStandardMaterial({ color: '#a9a06a', roughness: 0.85 });
  const beamMat = new THREE.MeshStandardMaterial({ color: '#b98a52', roughness: 0.8 });
  const conc = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, map: speckleTexture('#a6a49e') });
  const pierMat = new THREE.MeshStandardMaterial({ color: '#c9c7c0', roughness: 0.95 });
  const top = -c.deck, d = c.joist.depth, yc = top - d / 2, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

  // the slab, less the opening cut for the sewer connection
  const sl = new THREE.Group(), h = c.drop.size / 2, D = c.drop;
  g.add(sl);
  for (const [x0, z0, x1, z1] of [[c.x0, c.z0, D.x - h, c.z1], [D.x + h, c.z0, c.x1, c.z1], [D.x - h, c.z0, D.x + h, D.z - h], [D.x - h, D.z + h, D.x + h, c.z1]]) {
    if (x1 > x0 && z1 > z0) addBox(sl, conc, x0, c.slab - c.slabT, z0, x1 - x0, c.slabT, z1 - z0, { cast: false });
  }
  tag(sl, { id: 'Existing slab', type: 'Concrete slab on grade (existing)', width: c.x1 - c.x0, depth: c.z1 - c.z0, materials: ['crawlSlab'], notes: c.notes.slab });

  // joists: in three bays between the ledgers and the flush girders
  const L = c.z0 + T, R = c.z1 - T, gw = c.girder.width / 2;
  const bays = [[L, c.girders[0] - gw], ...c.girders.map((z, i) => [z + gw, (c.girders[i + 1] ?? R + gw) - gw])];
  const xs = [c.x0 + T / 2, ...(c.joist.extra || []), c.x1 - T / 2];
  for (let x = c.joist.first; x < c.x1 - 3; x += c.joist.spacing) xs.push(x);
  const holes = [c.hatch, ...(c.openings || [])].filter(Boolean), list = [];
  const joist = (x, za, zb) => zb - za > 1 && list.push([[x, yc, za], [x, yc, zb], X, T, d]);
  for (const x of xs) for (const [za, zb] of bays) {
    const H = holes.find((h) => x > h.x0 && x < h.x1 && h.z0 < zb && h.z1 > za);
    if (H) { joist(x, za, H.z0 - 2 * T); joist(x, H.z1 + 2 * T, zb); } else joist(x, za, zb);
  }
  for (const H of holes) {
    const [za, zb] = bays.find(([a, b]) => H.z0 >= a && H.z1 <= b);
    for (const x of [H.x0 - 1.5 * T, H.x1 + 1.5 * T]) joist(x, za, zb); // doubled trimmers
    for (const z of [...(H.z0 - 2 * T > za ? [H.z0 - T / 2, H.z0 - 1.5 * T] : []), H.z1 + T / 2, H.z1 + 1.5 * T]) list.push([[H.x0, yc, z], [H.x1, yc, z], Z, T, d]); // doubled headers
  }
  const jm = memberMesh(wood, list, 'crawl joists');
  g.add(jm);
  tag(jm, { id: 'First floor joists', type: 'Floor framing', depth: d, materials: ['crawlJoists'], notes: c.notes.joists });

  const lm = memberMesh(treated, [c.z0 + T / 2, c.z1 - T / 2].map((z) => [[c.x0, yc, z], [c.x1, yc, z], Z, T, d]), 'ledgers');
  g.add(lm);
  tag(lm, { id: 'Ledgers', type: 'Pressure-treated ledgers', depth: d, materials: ['crawlLedger'], notes: c.notes.ledger });

  for (const [i, z] of c.girders.entries()) {
    const m = memberMesh(beamMat, [[[c.x0 + 0.5, top - c.girder.depth / 2, z], [c.x1 - 0.5, top - c.girder.depth / 2, z], Z, c.girder.width, c.girder.depth]], 'girder');
    g.add(m);
    tag(m, { id: `Beam ${'AB'[i]}`, type: 'Floor beam (girder)', length: c.x1 - c.x0, width: c.girder.width, height: c.girder.depth, materials: ['crawlGirder'], notes: c.notes.girders });
  }
  const under = top - c.girder.depth, P = c.posts;
  const at = c.girders.flatMap((z, i) => P.xs.map((x, j) => [x, z, `Post ${'AB'[i]}${j + 1}`]));
  for (const [i, [x, z]] of (P.extra || []).entries()) at.push([x, z, `Stair post${P.extra.length > 1 ? ` ${i + 1}` : ''}`]);
  for (const [x, z, id] of at) {
    const pg = new THREE.Group();
    g.add(pg);
    addBox(pg, pierMat, x - P.pier / 2, c.slab, z - P.pier / 2, P.pier, P.pierH, P.pier);
    addBox(pg, beamMat, x - P.size / 2, c.slab + P.pierH, z - P.size / 2, P.size, under - c.slab - P.pierH, P.size);
    tag(pg, { id, type: 'Post on a concrete pier', height: under - c.slab, materials: ['crawlPost'], notes: c.notes.posts });
  }
  return g;
}

// Handrails outside: { id, path: [[x, y, z], …] (the rail), posts: [index, …] with foot: [y, …] }
export function buildHandrails(root, rails, M, tag) {
  for (const r of rails || []) {
    const g = new THREE.Group(), up = new THREE.Vector3(0, 1, 0);
    root.add(g);
    const bar = (a, b, w) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, A.distanceTo(B), 12), M.black);
      m.position.copy(A).lerp(B, 0.5);
      m.quaternion.setFromUnitVectors(up, B.clone().sub(A).normalize());
      m.castShadow = true;
      g.add(m);
    };
    r.path.forEach((p, i) => { if (r.path[i + 1]) bar(p, r.path[i + 1], 1.5); if (r.foot[i] !== undefined) bar([p[0], r.foot[i], p[2]], p, 1.25); });
    tag(g, { id: r.id, type: 'Handrail', notes: r.notes });
  }
}
export const crawlSummary = (c) => `${fmtIn(-c.slab)} from the slab to the finished floor, ${fmtIn(-c.deck - c.girder.depth - c.slab)} clear under the beams and joists; ${c.posts.xs.length * c.girders.length + (c.posts.extra || []).length} posts at ${fmtFtIn(c.posts.xs[1] - c.posts.xs[0])}.`;
