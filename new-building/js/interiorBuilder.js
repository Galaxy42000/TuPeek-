import * as THREE from 'three';
import { seamRibs } from './roofBuilder.js';
import { brickTexture, normalFromTexture } from './materials.js';
import { addBox, addMesh } from './geometry.js';
import * as F from './fixtures.js';

// Interior pieces for the house builder: a straight stair, glass guards, LED lighting and
// the kitchen, bath and furniture fixtures of a modern interior. Plan inches, y up from
// the floor of the level they are on. Fixtures follow fixtures.js: built in a footprint
// frame (x along the width, back at z = 0, front facing +z) that placeFootprint turns
// to face the right way.

const std = (color, roughness = 0.6, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

// Materials these pieces share (made once per build, from the palette).
export function interiorMaterials(p = {}) {
  return {
    tread: std(p.treads || '#b98d5f', 0.55),
    steelDark: std('#26282b', 0.45, 0.6),
    guardGlass: new THREE.MeshStandardMaterial({ color: '#dcebf0', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
    led: std('#ffffff', 0.4, 0, { emissive: '#fff3df', emissiveIntensity: 2.2 }),
    ledTrim: std('#f4f4f2', 0.5),
    fabric: std(p.fabric || '#8a8d91', 0.95),
    fabricLight: std(p.fabricLight || '#d9d4cb', 0.95),
    linen: std('#f3f1ec', 0.95),
    railPaint: std('#f4f3f0', 0.5),
    wood: std(p.furnitureWood || '#7a5a3e', 0.6),
    blackMetal: std('#1d1e20', 0.5, 0.5),
    quartz: std(p.counter || '#eeeeec', 0.25),
    tileWall: std(p.showerTile || '#d8d6d1', 0.35),
    screen: new THREE.MeshStandardMaterial({ color: '#1c1e20', roughness: 0.9, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide }),
  };
}

// ---------- stair ----------
// A straight stair running north–south: { x0, x1 (sides), bottom (z of the first riser),
// top (z of the last riser, at the upper floor), rise (floor to floor), risers }. Open
// risers: wood treads on two dark steel stringers, with a strip of LED light under the
// nose of each tread and a steel handrail on the side given by `rail` ('west' | 'east').
// An east–west stair (along: 'x'): { z0, z1 (sides), bottom, top (x of the first and last
// risers), rail: 'north' | 'south' }, built as a north–south one turned a quarter round.
export function stair(parent, ctx, I, s) {
  if (s.along === 'x') {
    // turned +90° about y: local x → plan −z, local z → plan x
    const turn = new THREE.Group();
    turn.rotation.y = Math.PI / 2;
    parent.add(turn);
    stairNS(turn, ctx, I, { ...s, along: undefined, x0: -s.z1, x1: -s.z0, rail: { north: 'east', south: 'west' }[s.rail] });
    return turn;
  }
  return stairNS(parent, ctx, I, s);
}

function stairNS(parent, ctx, I, s) {
  const n = s.risers ?? Math.round(s.rise / 7.5), r = s.rise / n, runs = n - 1;
  const dir = Math.sign(s.top - s.bottom), go = Math.abs(s.top - s.bottom) / runs; // tread depth
  const w = s.x1 - s.x0, g = new THREE.Group();
  for (let i = 1; i <= runs; i++) {
    const y = i * r, za = s.bottom + dir * (i - 1) * go, zb = za + dir * go;
    const z0 = Math.min(za, zb) - (dir < 0 ? 1 : 0), d = go + 1; // 1″ nosing over the riser below
    addBox(g, I.tread, s.x0 + 1, y - 1.75, z0, w - 2, 1.75, d);
    // a steel bar across each open riser, so no gap passes a 4″ sphere (IRC R311.7.5.1)
    const gapTop = y - 1.75, gapBot = (i - 1) * r;
    addMesh(g, new THREE.CylinderGeometry(0.3, 0.3, w - 4, 8).rotateZ(Math.PI / 2), I.blackMetal, s.x0 + w / 2, (gapTop + gapBot) / 2, za);
    // LED strip under the nose
    addBox(g, I.led, s.x0 + 3, y - 1.9, dir < 0 ? z0 + 0.6 : z0 + d - 1.1, w - 6, 0.15, 0.5, { cast: false });
  }
  // stringers: plates along each side from the floor to the upper floor
  const len = Math.hypot(Math.abs(s.top - s.bottom), s.rise), ang = Math.atan2(s.rise, Math.abs(s.top - s.bottom));
  for (const x of [s.x0 + 1, s.x1 - 1.5]) {
    const st = new THREE.Group();
    st.position.set(x, 0, s.bottom);
    st.rotation.x = dir < 0 ? ang : -ang;
    addBox(st, I.steelDark, 0, -9, dir < 0 ? -len : 0, 0.5, 9, len);
    g.add(st);
  }
  // a stock wood railing: a handrail 36″ above the nosings from a painted newel at the foot to
  // one at the top (which belongs to the guard upstairs), and two ¾″ round metal balusters on
  // every tread
  if (s.rail && s.railStyle === 'baluster') {
    const x = s.rail === 'west' ? s.x0 + 2.5 : s.x1 - 2.5, at = (t) => r + (t * r) / go + 36; // (top of the rail, t from the first riser)
    const rail = new THREE.Group();
    rail.position.set(x, at(0), s.bottom);
    rail.rotation.x = dir < 0 ? ang : -ang;
    addBox(rail, I.tread, -1, -1.75, dir < 0 ? -len : 0, 2, 1.75, len);
    g.add(rail);
    newel(g, I, x, s.bottom + dir * 1.75, at(1.75) + 3, 3.5);
    for (let i = 1; i <= runs; i++) for (const f of [0.25, 0.75]) {
      const t = (i - 1 + f) * go, y = i * r, hb = at(t) - 1.9 - y;
      if (t > 5) addMesh(g, new THREE.CylinderGeometry(0.375, 0.375, hb, 8), I.blackMetal, x, y + hb / 2, s.bottom + dir * t);
    }
  } else if (s.rail) { // handrail at 34″ above the nosing line, on posts from the wall side
    const x = s.rail === 'west' ? s.x0 + 2.5 : s.x1 - 2.5, rail = new THREE.Group();
    rail.position.set(x, 34, s.bottom);
    rail.rotation.x = dir < 0 ? ang : -ang;
    addMesh(rail, new THREE.CylinderGeometry(0.75, 0.75, len, 12).rotateX(Math.PI / 2), I.blackMetal, 0, 0, (dir * len) / 2);
    g.add(rail);
  }
  parent.add(g);
  return g;
}

// A square painted newel post, centred at x, z, with a flat cap.
function newel(g, I, x, z, h, size) {
  addBox(g, I.railPaint, x - size / 2, 0, z - size / 2, size, h - 0.75, size);
  addBox(g, I.railPaint, x - size / 2 - 0.4, h - 0.75, z - size / 2 - 0.4, size + 0.8, 0.75, size + 0.8);
}

// ---------- glass guard ----------
// Frameless glass guard along a line { from: [x, z], to: [x, z], height (42) } on the floor,
// with a slim dark top rail.
export function glassGuard(parent, I, gd) {
  const [x0, z0] = gd.from, [x1, z1] = gd.to, len = Math.hypot(x1 - x0, z1 - z0), h = gd.height ?? 42;
  const g = new THREE.Group();
  g.position.set(x0, gd.base ?? 0, z0); // (base: the floor it stands on, for a platform outside)
  g.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
  if (gd.style === 'baluster') {
    // stock wood railing: `posts` [{ at (along the line), size (3½), off (sideways) }], a wood
    // handrail and bottom rail between them, and ¾″ round metal balusters less than 4″ apart
    const posts = (gd.posts || []).map((p) => ({ size: 3.5, off: 0, ...p }));
    for (const p of posts) newel(g, I, p.at, p.off, h + 2, p.size);
    addBox(g, I.tread, 0, h - 1.75, -1, len, 1.75, 2);
    addBox(g, I.tread, 0, 2.5, -0.75, len, 1.25, 1.5);
    const ends = [0, ...posts.flatMap((p) => [p.at - p.size / 2, p.at + p.size / 2]), len].map((v) => Math.min(len, Math.max(0, v)));
    for (let i = 0; i < ends.length; i += 2) {
      const span = ends[i + 1] - ends[i], n = Math.ceil((span + 0.75) / 4.5);
      for (let k = 1; k < n && span > 4; k++) addMesh(g, new THREE.CylinderGeometry(0.375, 0.375, h - 5.5, 8), I.blackMetal, ends[i] + (span * k) / n, 3.75 + (h - 5.5) / 2, 0);
    }
    parent.add(g);
    return g;
  }
  if (gd.style === 'rail') {
    // modern railing: square black steel posts at most 4′ apart, a flat top rail, and
    // horizontal round bars 3½″ apart (no gap passes a 4″ sphere)
    const n = Math.max(1, Math.ceil(len / 48));
    for (let i = 0; i <= n; i++) addBox(g, I.blackMetal, Math.min(len - 2, (len * i) / n - 1), 0, -1, 2, h - 1.5, 2);
    addBox(g, I.blackMetal, 0, h - 1.5, -1.5, len, 1.5, 3); // top rail
    for (let y = 3.5; y < h - 2; y += 3.5) addMesh(g, new THREE.CylinderGeometry(0.25, 0.25, len, 6).rotateZ(Math.PI / 2), I.blackMetal, len / 2, y, 0, { cast: false });
    parent.add(g);
    return g;
  }
  addBox(g, I.blackMetal, 0, 0, -1, len, 2, 2); // shoe
  addBox(g, I.guardGlass, 0.5, 2, -0.25, len - 1, h - 3.5, 0.5, { cast: false });
  addBox(g, I.blackMetal, 0, h - 1.5, -0.75, len, 1.5, 1.5); // top rail
  parent.add(g);
  return g;
}

// ---------- LED lighting ----------
// A 4″ recessed LED wafer light set into the ceiling at height y; tilt = slope of the
// ceiling (radians) rising toward +z, for sloped ceilings.
export function ledLight(parent, I, x, y, z, tilt = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.x = -tilt;
  addMesh(g, new THREE.CylinderGeometry(2.6, 2.6, 0.25, 24), I.ledTrim, 0, -0.12, 0, { cast: false, receive: false });
  addMesh(g, new THREE.CylinderGeometry(2.1, 2.1, 0.27, 24), I.led, 0, -0.14, 0, { cast: false, receive: false });
  parent.add(g);
  return g;
}

// A grid of recessed lights over a room, about `spacing` apart, kept `inset` in from the
// walls; ceilingAt(x, z) gives the height and slopeAt(x, z) the tilt. Returns the points.
export function lightGrid(r, spacing = 60, inset = 24) {
  const w = r.x1 - r.x0, d = r.z1 - r.z0;
  const nx = Math.max(1, Math.round((w - 2 * inset) / spacing) + 1), nz = Math.max(1, Math.round((d - 2 * inset) / spacing) + 1);
  const at = (a0, len, n, i) => (n === 1 ? a0 + len / 2 : a0 + inset + ((len - 2 * inset) * i) / (n - 1));
  const pts = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) pts.push([at(r.x0, w, nx, i), at(r.z0, d, nz, j)]);
  return pts;
}

// ---------- fixtures ----------
// Kinds built here (see `fixtures` in rooms/building.js):
//  • kitchenRun: base cabinets under a quartz top; `parts` along the run, each { kind:
//    'base' | 'drawers' | 'sink' | 'dishwasher' | 'range' | 'fridge' | 'pantry' | 'oven',
//    width }, uppers: [[from, to], …] along the run, with LED strips under them;
//  • island: cabinets on the back, a waterfall quartz top overhanging the front for
//    stools (`seats`), optional induction cooktop (`cooktop: true`);
//  • bed, sofa, armchair, diningTable (with chairs), coffeeTable, desk, nightstand, rug,
//    loungeChair, bistroTable;
//  • shower (glass enclosure on a tiled floor), tub (alcove), washerDryer, wardrobe.
export const KINDS = new Set(['kitchenRun', 'island', 'bed', 'sofa', 'armchair', 'diningTable', 'coffeeTable', 'desk', 'nightstand', 'rug', 'loungeChair', 'bistroTable', 'shower', 'tub', 'washerDryer', 'wardrobe', 'tvConsole', 'pendants', 'awning', 'soffit', 'stove', 'splitHead']);

export function fixture(g, ctx, I, it) {
  const M = ctx.M, w = it.width, d = it.depth;
  const run = { depth: 24, height: 34.5, toeKick: 4, counterThickness: 1.5 };
  switch (it.kind) {
    case 'kitchenRun': {
      let x = 0;
      const top = run.height + run.counterThickness;
      for (const p of it.parts) {
        const pg = new THREE.Group();
        pg.position.x = x;
        g.add(pg);
        if (p.kind === 'fridge') F.fridge(pg, ctx, p.width, 70, 30);
        else if (p.kind === 'pantry' || p.kind === 'oven') {
          F.tallCabinet(pg, ctx, p.width, it.tall ?? 90, 24, 4, { fronts: p.kind === 'oven' ? 'stacked' : 'stacked' });
          if (p.kind === 'oven') {
            for (const [y, h] of [[30, 24], [56, 22]]) {
              addBox(pg, M.steel, 1, y, 24, p.width - 2, h, 0.8);
              addBox(pg, M.blackGlass, 4, y + 5, 24.8, p.width - 8, h - 9, 0.05, { cast: false });
            }
          }
        } else if (p.kind === 'range') F.range(pg, ctx, p.width, run, { cooktop: 'induction' });
        else if (p.kind === 'dishwasher') F.dishwasher(pg, ctx, p.width, run);
        else F.baseCabinet(pg, ctx, p.width, run, p.kind === 'drawers' ? 'drawers3' : 'doors', { doors: p.width > 24 ? 2 : 1 });
        if (!['fridge', 'pantry', 'oven', 'range'].includes(p.kind)) addBox(pg, I.quartz, 0, run.height, 0, p.width, run.counterThickness, 25.5);
        if (p.kind === 'sink') {
          F.sinkBasin(pg, ctx, p.width / 2 - 13, 4, 26, 17, top);
          F.faucet(pg, ctx, p.width / 2, 2.5, top);
        }
        if (p.kind === 'range' && it.hood !== false) F.hood(pg, ctx, p.width, 66, it.ceiling ?? 108);
        x += p.width;
      }
      for (const [a, b] of it.uppers || []) {
        F.upperCabinet(g, ctx, b - a, 54, (it.ceiling ?? 108) - 54 - 12, 13, 'doors', { doors: b - a > 24 ? 2 : 1 });
        g.children[g.children.length - 1].position.x = a;
        addBox(g, I.led, a + 1, 53.8, 10, b - a - 2, 0.2, 0.6, { cast: false }); // LED strip under the uppers
      }
      break;
    }
    case 'island': {
      const top = 36, cab = 24, over = d - cab;
      // cabinets face the back (the kitchen side); the top overhangs the front for stools
      const cg = new THREE.Group();
      g.add(cg);
      F.baseCabinet(cg, ctx, w - 3, run, 'drawers3', { material: 'island' });
      cg.rotation.y = Math.PI;
      cg.position.set(w - 1.5, 0, cab);
      addBox(g, I.quartz, 0, top - 1.5, 0, w, 1.5, d); // top
      addBox(g, I.quartz, 0, 0, 0, 1.5, top - 1.5, d); // waterfall ends
      addBox(g, I.quartz, w - 1.5, 0, 0, 1.5, top - 1.5, d);
      if (it.cooktop) {
        addBox(g, M.blackGlass, w / 2 - 15, top, 3, 30, 0.2, 20, { cast: false });
        for (const [cx, cz, r] of [[-7, 8, 3.6], [7, 8, 3], [-7, 17, 3], [7, 17, 3.6]]) {
          const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.2, r, 40).rotateX(-Math.PI / 2), M.zone);
          m.position.set(w / 2 + cx, top + 0.22, 3 + cz - 3);
          g.add(m);
        }
      }
      for (let i = 0; i < (it.seats ?? 0); i++) F.stool(g, ctx, (w * (i + 0.5)) / it.seats, cab + over + 6, 25, { back: 'low', rot: 0 });
      break;
    }
    case 'bed': {
      const mat = I.fabric;
      addBox(g, I.wood, 0, 0, 0, w, 12, d); // platform
      addBox(g, I.linen, 1, 12, 4, w - 2, 9, d - 5); // mattress
      addBox(g, I.fabricLight, 0.5, 21, d * 0.42, w - 1, 1.2, d * 0.58 - 1); // duvet
      addBox(g, mat, -2, 0, -1, w + 4, 44, 3); // upholstered headboard
      for (const px of [w * 0.06, w * 0.54]) addBox(g, I.linen, px, 21, 6, w * 0.4, 5, 14); // pillows
      break;
    }
    case 'nightstand':
      addBox(g, I.wood, 0, 4, 0, w, 20, d);
      addBox(g, I.blackMetal, 2, 0, 2, w - 4, 4, d - 4);
      break;
    case 'sofa': {
      const mat = it.light ? I.fabricLight : I.fabric;
      addBox(g, I.blackMetal, 2, 0, 2, w - 4, 4, d - 4);
      addBox(g, mat, 0, 4, d - 24, w, 13, 24); // seat
      addBox(g, mat, 0, 4, 0, w, 30, d - 24); // back
      addBox(g, mat, 0, 4, 0, 5, 22, d); // arms
      addBox(g, mat, w - 5, 4, 0, 5, 22, d);
      break;
    }
    case 'armchair':
    case 'loungeChair': {
      addBox(g, I.blackMetal, 2, 0, 2, w - 4, 6, d - 4);
      addBox(g, I.fabricLight, 0, 6, 8, w, 10, d - 8);
      addBox(g, I.fabricLight, 0, 6, 0, w, 28, 8);
      break;
    }
    case 'coffeeTable':
      addBox(g, I.wood, 0, 14, 0, w, 2, d);
      addBox(g, I.blackMetal, 2, 0, 2, w - 4, 14, d - 4);
      break;
    case 'pendants': {
      // LED pendants hung from the ceiling (it.ceiling) to `bottom`: `count` cylinders, or
      // one linear bar (linear: true), along the width
      const cz = d / 2, top = it.ceiling ?? 108, b = it.bottom ?? 66;
      if (it.linear) {
        addBox(g, I.blackMetal, 0, b, cz - 2, w, 3, 4);
        addBox(g, I.led, 1, b - 0.1, cz - 1.2, w - 2, 0.15, 2.4, { cast: false });
        for (const x of [4, w - 4]) addMesh(g, new THREE.CylinderGeometry(0.1, 0.1, top - b - 3, 6), I.blackMetal, x, (top + b + 3) / 2, cz, { cast: false });
        break;
      }
      for (let i = 0; i < (it.count ?? 1); i++) {
        const x = (w * (i + 0.5)) / (it.count ?? 1);
        addMesh(g, new THREE.CylinderGeometry(3.5, 3.5, 9, 28, 1, true), I.blackMetal, x, b + 4.5, cz);
        addMesh(g, new THREE.CylinderGeometry(3.3, 3.3, 0.2, 28), I.led, x, b + 0.6, cz, { cast: false });
        addMesh(g, new THREE.CylinderGeometry(0.1, 0.1, top - b - 9, 6), I.blackMetal, x, (top + b + 9) / 2, cz, { cast: false });
      }
      break;
    }
    case 'awning': {
      // modern canopy cantilevered off the wall (back at z = 0, projecting `depth`):
      // a black steel frame and deck, cedar slats underneath with LED downlights, and
      // slim tie rods from the front edge up to the wall every 8′ or so. The underside is
      // level at `bottom`; with `slope` (rise per inch of run) the top falls from the wall to
      // the front, so the canopy is a wedge, deepest at the wall and `thickness` at the front,
      // and leaves and twigs slide off.
      const b = it.bottom ?? 96, hf = it.thickness ?? 8, sl = it.slope ?? 0, hb = hf + sl * d;
      const cedar = std(it.slats || '#b88d5e', 0.7);
      addBox(g, I.blackMetal, 0, b, 0, w, hb, 2); // ledger on the wall
      addBox(g, I.blackMetal, 0, b, d - 2, w, hf, 2); // front fascia
      // the ends: wedge-shaped plates
      const end = new THREE.Shape([new THREE.Vector2(0, b), new THREE.Vector2(-d, b), new THREE.Vector2(-d, b + hf), new THREE.Vector2(0, b + hb)]);
      const endGeo = new THREE.ExtrudeGeometry(end, { depth: 2, bevelEnabled: false }).rotateY(Math.PI / 2);
      for (const x of [0, w - 2]) {
        const m = new THREE.Mesh(endGeo, I.blackMetal);
        m.position.x = x;
        m.castShadow = m.receiveShadow = true;
        g.add(m);
      }
      // the deck on top, following the slope
      const ang = Math.atan2(hb - hf, d), len = Math.hypot(d, hb - hf);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 1.25, len), I.blackMetal);
      deck.position.set(w / 2, b + (hb + hf) / 2 - 0.62, d / 2);
      deck.rotation.x = ang;
      deck.castShadow = deck.receiveShadow = true;
      g.add(deck);
      // roofed with the house's standing-seam metal: panels with a raised seam every 16″
      // running down the slope from the wall to the front edge
      if (ctx.M.roofSeam) {
        const top = new THREE.PlaneGeometry(w - 0.5, len - 0.25).rotateX(-Math.PI / 2);
        const tp = top.attributes.position, tu = top.attributes.uv;
        for (let i = 0; i < tp.count; i++) tu.setXY(i, tp.getX(i) + w / 2, tp.getZ(i));
        const sheet = new THREE.Mesh(top, ctx.M.shingles);
        sheet.position.y = 0.64;
        sheet.receiveShadow = true;
        deck.add(sheet);
        const us = [];
        for (let u = -w / 2 + 0.55 ; u < w / 2 - 1; u += 16) us.push(u);
        deck.add(seamRibs(us.filter((u) => u > -w / 2 + 1), (u, v) => [u, 0.64, v], -len / 2 + 0.125, len / 2 - 0.125, ctx.M.roofSeam, { h: 1.25 }));
      }
      // level underside: cedar slats (or, with `boards`, tongue-and-groove boards in
      // palette.porchCeiling running the length of it) and LED downlights
      if (it.boards) {
        const pg = new THREE.PlaneGeometry(w - 4, d - 4).rotateX(Math.PI / 2), q = pg.attributes.position, uv = pg.attributes.uv;
        for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) + w / 2, q.getZ(i));
        ctx.M.porchBoards ??= Object.assign(ctx.M.ceilingWood.clone(), { emissive: new THREE.Color('#ffffff'), emissiveMap: ctx.M.ceilingWood.map, emissiveIntensity: 0.3 }); // (the downlights' glow, so the boards' color shows in the shade)
        const boards = new THREE.Mesh(pg, ctx.M.porchBoards);
        boards.position.set(w / 2, b + 1, d / 2);
        boards.receiveShadow = true;
        g.add(boards);
      } else for (let z = 3; z + 3 <= d - 3; z += 4) addBox(g, cedar, 2.5, b + 1, z, w - 5, 0.75, 3, { cast: false });
      for (let x = 24; x < w - 12; x += 48) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.2, 20), I.led);
        m.position.set(x, b + 0.9, d / 2);
        g.add(m);
      }
      // a porch roof: timber posts at the front edge down to the porch floor instead of tie rods
      if (it.posts) {
        const post = std(it.postColor || '#8a6a4a', 0.75), n = Math.max(2, Math.round(w / (it.postSpacing ?? 108)) + 1), ps = it.postSize ?? 6;
        // it.piers: { size, height, cap, color, mortar, capColor }: a square brick pier under
        // each post, flush with the front edge, its cast stone cap `height` above the floor;
        // the post stands on the cap
        const pr = it.piers, base = it.postBase ?? 0;
        let brick, capMat;
        if (pr) {
          const map = brickTexture(pr.color || '#7b7e82', pr.mortar || '#b3b2ad');
          brick = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88, map, normalMap: normalFromTexture(map, 4) });
          capMat = std(pr.capColor || '#a7a7a2', 0.85);
        }
        for (let i = 0; i < n; i++) {
          if (!pr) {
            const x = ps / 2 + 1 + ((w - ps - 2) * i) / (n - 1);
            addBox(g, post, x - ps / 2, base, d - ps - (it.postInset ?? 2), ps, b - base, ps);
            continue;
          }
          const P = pr.size ?? 16, cap = pr.cap ?? 2, top = pr.height ?? 30, x = P / 2 + ((w - P) * i) / (n - 1), z = d - P / 2;
          addBox(g, brick, x - P / 2, base, z - P / 2, P, top - cap - base, P);
          addBox(g, capMat, x - P / 2 - 1, top - cap, z - P / 2 - 1, P + 2, cap, P + 2);
          addBox(g, post, x - ps / 2, top, z - ps / 2, ps, b - top, ps);
        }
        break;
      }
      const rodTop = it.rodTop ?? b + 34, n = Math.max(2, Math.round(w / 96) + 1);
      for (let i = 0; i < n; i++) {
        const x = 6 + ((w - 12) * i) / (n - 1), a = new THREE.Vector3(x, b + hf - 0.5, d - 3), back = it.rodBack ?? 0, e = new THREE.Vector3(x, rodTop, 0.5 - back); // rodBack: how far the wall up there stands back from the one the canopy is on
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, a.distanceTo(e), 10), I.blackMetal);
        rod.position.copy(a).lerp(e, 0.5);
        rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), e.clone().sub(a).normalize());
        g.add(rod);
        addBox(g, I.blackMetal, x - 1.5, rodTop - 1.5, -back, 3, 3, 0.75); // wall plate
      }
      break;
    }
    case 'tvConsole':
      addBox(g, I.wood, 0, 6, 0, w, 16, d);
      if (it.tv !== false) addBox(g, M.black, w / 2 - 30, it.tvAt ?? 52, 1, 60, 34, 1.5); // TV on the wall above
      break;
    case 'rug':
      addBox(g, std(it.color || '#a7a49e', 1), 0, 0.02, 0, w, 0.35, d, { cast: false });
      break;
    case 'diningTable':
    case 'bistroTable': {
      const h = 29.5;
      addBox(g, I.wood, 0, h - 1.5, 0, w, 1.5, d);
      for (const [lx, lz] of [[3, 3], [w - 5, 3], [3, d - 5], [w - 5, d - 5]]) addBox(g, I.blackMetal, lx, 0, lz, 2, h - 1.5, 2);
      const chairs = it.chairs ?? 0;
      const per = Math.ceil(chairs / 2);
      for (let i = 0; i < chairs; i++) {
        const side = i < per ? -1 : 1, k = i < per ? i : i - per, cx = (w * (k + 0.5)) / per;
        const cz = side < 0 ? -10 : d + 10, cg = new THREE.Group();
        cg.position.set(cx, 0, cz);
        if (side > 0) cg.rotation.y = Math.PI;
        addBox(cg, I.fabricLight, -9, 17, -9, 18, 2.5, 17);
        addBox(cg, I.fabricLight, -9, 17, -11, 18, 16, 2);
        for (const [lx, lz] of [[-8, -10], [7, -10], [-8, 6], [7, 6]]) addBox(cg, I.blackMetal, lx, 0, lz, 1, 17, 1);
        g.add(cg);
      }
      break;
    }
    case 'desk':
      addBox(g, I.wood, 0, 28.5, 0, w, 1.5, d);
      addBox(g, I.blackMetal, 1, 0, 1, 1.5, 28.5, d - 2);
      addBox(g, I.blackMetal, w - 2.5, 0, 1, 1.5, 28.5, d - 2);
      break;
    case 'soffit': // a dropped box under the ceiling: lights: [[x, z], …] on its underside
      addBox(g, M.wall, 0, it.bottom, 0, w, it.height, d);
      for (const [x, z] of it.lights || []) ledLight(g, I, x, it.bottom, z);
      break;
    case 'stove': { // a small direct-vent stove on legs, its glass on the front (+z)
      const iron = ctx.color('#26282a'), h = it.height, leg = 5;
      for (const x of [1.5, w - 3.5]) for (const z of [1.5, d - 3.5]) addBox(g, iron, x, 0, z, 2, leg, 2);
      addBox(g, iron, 0, leg, 0, w, h - leg - 1.5, d);
      addBox(g, iron, -0.8, h - 1.5, -0.4, w + 1.6, 1.5, d + 1.6);
      M.stoveGlow ??= new THREE.MeshStandardMaterial({ color: '#3a1606', emissive: '#ff7a1f', emissiveIntensity: 1.1, roughness: 0.25 });
      addBox(g, M.stoveGlow, 3, leg + 4, d, w - 6, h - leg - 10, 0.4, { cast: false });
      for (const x of [w / 3, (2 * w) / 3]) addBox(g, iron, x - 0.4, leg + 4, d + 0.4, 0.8, h - leg - 10, 0.3, { cast: false });
      break;
    }
    case 'splitHead': { // a ductless mini-split's wall head, its outlet along the bottom of the front (+z)
      const b = it.bottom ?? 84, h = it.height, body = ctx.color('#f3f3f0');
      addBox(g, body, 0, b + 2, 0, w, h - 2, d);
      addBox(g, body, 0.4, b, 0, w - 0.8, 2, d - 2.2);
      addBox(g, ctx.color('#3b3f42'), 1.2, b + 1.1, d - 2.4, w - 2.4, 1.1, 2.2, { cast: false });
      addBox(g, body, 1.2, b + 0.6, d - 1.2, w - 2.4, 0.35, 1.6);
      break;
    }
    case 'wardrobe':
      F.tallCabinet(g, ctx, w, it.height ?? 96, d, 3, { fronts: 'doors', doors: Math.max(2, Math.round(w / 20)) });
      break;
    case 'washerDryer': {
      const half = w / 2;
      for (const x of [0.5, half + 0.5]) {
        const uw = half - 1;
        addBox(g, M.appliance, x, 0, 0, uw, 37, d - 2);
        addBox(g, M.black, x + 1.5, 32, d - 2, uw - 3, 3, 0.3, { cast: false }); // controls
        addMesh(g, new THREE.CylinderGeometry(8.5, 8.5, 1, 36).rotateX(Math.PI / 2), M.trim, x + uw / 2, 16, d - 1.5);
        addMesh(g, new THREE.CylinderGeometry(6.5, 6.5, 1.1, 36).rotateX(Math.PI / 2), M.blackGlass, x + uw / 2, 16, d - 1.4);
      }
      addBox(g, I.quartz, 0, 38.5, 0, w, 1.5, d); // folding counter on top
      break;
    }
    case 'shower': {
      // tiled floor and walls, a frameless glass panel and door along the front (+z) edge
      addBox(g, I.tileWall, 0, 0, 0, w, 0.75, d, { cast: false });
      addBox(g, I.guardGlass, 0, 0.75, d - 0.5, w * 0.55, 76, 0.4, { cast: false });
      addBox(g, I.guardGlass, w * 0.55 + 0.5, 0.75, d - 0.5, w * 0.45 - 0.5, 76, 0.4, { cast: false });
      addBox(g, I.blackMetal, 0, 76.75, d - 0.7, w, 0.8, 0.8);
      addMesh(g, new THREE.CylinderGeometry(4, 4, 0.4, 24), M.steel, w / 2, 80, 8); // rain head
      addBox(g, M.black, 2, 0.8, 2, 10, 0.05, 2, { cast: false }); // linear drain
      break;
    }
    case 'tub':
      addBox(g, M.porcelain, 0, 0, 0, w, 20, d);
      addBox(g, M.porcelainShade, 3, 6, 3, w - 6, 14.2, d - 6, { cast: false });
      addBox(g, I.guardGlass, w * 0.45, 20, d - 0.5, w * 0.55, 54, 0.4, { cast: false }); // glass splash panel
      break;
  }
}

// Screen panel in an opening of a screened porch (wall frame: wall body z ∈ [-t, 0]):
// a dark frame round the opening and insect screen across the middle of the wall.
export function screenOpening(parent, ctx, I, o, t) {
  const { start: x, width: w, bottom: y, height: h } = o, Fm = ctx.M.frame;
  if (o.points) {
    // a shaped screen (a triangle in a gable): a 1½″ frame along each edge, the screen
    // inside it
    const P = o.points, n = P.length;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = P[i], [bx, by] = P[(i + 1) % n];
      const bar = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(bx - ax, by - ay) + 1.5, 1.5, 1.5), Fm);
      bar.position.set((ax + bx) / 2, (ay + by) / 2, -t / 2);
      bar.rotation.z = Math.atan2(by - ay, bx - ax);
      bar.castShadow = true;
      parent.add(bar);
    }
    const cx = P.reduce((a, p) => a + p[0], 0) / n, cy = P.reduce((a, p) => a + p[1], 0) / n;
    const screen = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(P.map(([px, py]) => new THREE.Vector2(px + (cx - px) * 0.03, py + (cy - py) * 0.03)))), I.screen);
    screen.position.z = -t / 2;
    parent.add(screen);
    return;
  }
  addBox(parent, Fm, x, y, -t / 2 - 0.75, w, 1.5, 1.5);
  addBox(parent, Fm, x, y + h - 1.5, -t / 2 - 0.75, w, 1.5, 1.5);
  addBox(parent, Fm, x, y + 1.5, -t / 2 - 0.75, 1.5, h - 3, 1.5);
  addBox(parent, Fm, x + w - 1.5, y + 1.5, -t / 2 - 0.75, 1.5, h - 3, 1.5);
  addBox(parent, I.screen, x + 1.5, y + 1.5, -t / 2 - 0.05, w - 3, h - 3, 0.1, { cast: false });
}
