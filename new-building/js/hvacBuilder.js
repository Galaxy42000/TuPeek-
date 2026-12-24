import * as THREE from 'three';

// Heating and cooling (see `hvac` in rooms/heat9.js): a list of parts, each drawn from
//  path: [[x, y, z], …] with a diameter `d` (round ducts, pipes, line sets), and/or
//  boxes: [[x0, y0, z0, x1, y1, z1], …] (air handlers, plenums, rectangular ducts, grilles).
// The layer is hidden until the viewer's "Heating" checkbox turns it on, and draws through
// walls and floors (x-ray), except in the Heating view, where the house itself is ghosted.
const KINDS = {
  supply: { color: '#e4632c', type: 'Supply air duct' },
  return: { color: '#3f86c9', type: 'Return air duct' },
  unit: { color: '#39434d', type: 'Air handler' },
  line: { color: '#a45fd0', d: 1.8, type: 'Refrigerant line set (insulated copper)' },
  condensate: { color: '#2aa198', d: 1.05, type: 'Condensate drain, ¾″ PVC' },
  gas: { color: '#e0b400', d: 0.84, type: 'Propane line' },
  flue: { color: '#8b9299', d: 5, type: 'Direct vent (combustion air in, exhaust out)' },
  hot: { color: '#d8322f', d: 0.875, type: 'Hot water, ¾″ PEX' },
  cold: { color: '#2a62d6', d: 0.875, type: 'Cold water, ¾″ PEX' },
  mat: { color: '#f0a23a', type: 'Electric floor heat mat' },
  wood: { color: '#d6a868', type: 'Soffit framing' },
  steel: { color: '#8f999f', type: 'Hangers and straps' },
};

export function buildHvac(root, parts, tag, { solid = false } = {}) {
  if (!parts?.length) return null;
  const layer = new THREE.Group();
  layer.name = 'heating';
  layer.visible = false;
  root.add(layer);
  const mats = {}, up = new THREE.Vector3(0, 1, 0), hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const mat = (c) => (mats[c] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, transparent: true, ...(solid ? {} : { depthTest: false, opacity: 0.88 }) /* (transparent, so it is drawn after the ghosted house and over it) */ }));
  for (const p of parts) {
    const k = KINDS[p.kind], m = mat(p.color || k.color), r = Math.max(p.d ?? k.d ?? 1, solid ? 1.8 : 0) / 2, /* (thin pipes thicker in the Heating view) */ g = new THREE.Group();
    (p.path || []).forEach((a, i, all) => {
      const A = new THREE.Vector3(...a), b = all[i + 1];
      const joint = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 16, 10), m);
      joint.position.copy(A);
      g.add(joint);
      if (!b) return;
      const B = new THREE.Vector3(...b), len = A.distanceTo(B);
      if (len < 0.01) return;
      const rod = (rad, material) => {
        const s = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 18), material);
        s.position.copy(A).lerp(B, 0.5);
        s.quaternion.setFromUnitVectors(up, B.clone().sub(A).normalize());
        g.add(s);
      };
      rod(r, m);
      if (r < 1.5) rod(1.5, hitMat); // easier to click
    });
    for (const [x0, y0, z0, x1, y1, z1] of p.boxes || []) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
      s.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      g.add(s);
    }
    g.traverse((o) => (o.renderOrder = 16));
    tag(g, { id: p.id, type: p.type || k.type, materials: p.materials, notes: p.notes });
    layer.add(g);
  }
  return layer;
}

// The Heating view: everything but the heating layer and the visible equipment (fixtures
// with hvac: true) becomes a faint ghost, so the system can be seen on its own.
export function ghostHouse(root, layer) {
  const ghost = new THREE.MeshBasicMaterial({ color: '#8fa3b5', transparent: true, opacity: 0.055, depthWrite: false, side: THREE.DoubleSide });
  const walk = (o) => {
    if (o === layer || o.userData.hvac) return;
    if (o.isMesh && o.material?.visible !== false) { o.material = ghost; o.castShadow = o.receiveShadow = false; }
    if (o.isLine || o.isLineSegments) o.visible = false;
    o.children.forEach(walk);
  };
  walk(root);
}
