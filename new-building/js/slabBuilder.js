import * as THREE from 'three';
import { addBox, carve } from './geometry.js';
import { speckleTexture } from './materials.js';

// The existing slab with trenches cut through it for new plumbing (`slabWork` in
// rooms/slab12.js): { top, t, bottom (of the trenches), x0, x1, z0, z1, trenches: [{ id, box:
// [x0, z0, x1, z1], notes }], outside: the same, dug in the ground, notes }. Seen in the "Under-slab plumbing" view.
export function buildSlabWork(root, s, tag) {
  const g = new THREE.Group();
  g.name = 'slab work';
  root.add(g);
  const conc = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, map: speckleTexture('#a9a7a1') });
  const soil = new THREE.MeshStandardMaterial({ color: '#5e4c39', roughness: 1 }), gravel = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, map: speckleTexture('#6f6a61') });
  const left = s.trenches.reduce((rs, { box: [a, b, c, d] }) => carve(rs, { x: a, y: b, w: c - a, h: d - b }), [{ x: s.x0, y: s.z0, w: s.x1 - s.x0, h: s.z1 - s.z0 }]);
  const slab = new THREE.Group(), under = new THREE.Group();
  g.add(slab, under);
  for (const r of left) {
    addBox(slab, conc, r.x, s.top - s.t, r.y, r.w, s.t, r.h, { cast: false });
    addBox(under, soil, r.x, s.bottom, r.y, r.w, s.top - s.t - s.bottom, r.h, { cast: false });
  }
  tag(slab, { id: 'Existing slab', type: 'Concrete slab on grade (existing)', width: s.x1 - s.x0, depth: s.z1 - s.z0, materials: ['cutSlab'], notes: s.notes });
  tag(under, { id: 'Ground under the slab', type: 'Existing ground' });
  for (const { id, box: [a, b, c, d], notes } of s.trenches) {
    const m = addBox(g, gravel, a, s.bottom - 2, b, c - a, 2, d - b, { cast: false });
    tag(m, { id, type: 'Trench cut through the slab', width: c - a, depth: d - b, materials: ['slabTrench'], notes });
  }
  // the trench outside the wall: its bed of gravel, under the pipes
  for (const { id, box: [a, b, c, d], notes } of s.outside ?? []) {
    const m = addBox(g, gravel, a, s.bottom - 2, b, c - a, 2, d - b, { cast: false });
    tag(m, { id, type: 'Trench outside the house', width: c - a, depth: d - b, notes });
  }
  return g;
}
