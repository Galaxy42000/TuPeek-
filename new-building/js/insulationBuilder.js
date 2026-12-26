import * as THREE from 'three';
import { memberMesh, blockFraming, blockTopFraming, framingMaterial } from './framingBuilder.js';
import { gableGeometry } from './roofBuilder.js';

// The Insulation views (versions with palette.exteriorFoam), drawn on their own with the
// house ghosted:
//  • 'insulation': the whole insulated shell: the first floor's foam and furring over the
//    block, with the north wall peeled back layer by layer (cfg.insulationView.peel), the
//    batts in the second floor's walls, the roof, and the porch floor over heated rooms;
//  • 'insulation:detail': a piece of the north wall (cfg.insulationView.sample, stepped back at cfg.insulationView.steps) with its
//    layers pulled apart, in the order they go on.
// Positions along a wall are world inches (x on the north and south walls, z on the others);
// d is the distance out from the block's outside face.
const BOARD = 1.5, STRIP = 3.5, HEAD = 7.25;
const COLORS = { coat: '#3f6480', foam1: '#7fb0d3', foam2: '#bfdaec', xps: '#e7a3b8', tape: '#f4f6f7', strip: '#c98f4e', cross: '#e6bd80', board: '#b7bab8', cover: '#4a4d50', buck: '#2c3034', membrane: '#22282d', dimple: '#6b5a48', footing: '#b9b5ac', pipe: '#f2f2ee', gravel: '#9a968c', screen: '#2f7d70', screw: '#30363b', wall: '#f3d873', roof: '#f2ac6b', floor: '#e2c452', soil: '#8a7350' };

const cut = (r, h) => { // rectangle r = [a0, a1, y0, y1] less the hole h
  if (h[0] >= r[1] || h[1] <= r[0] || h[2] >= r[3] || h[3] <= r[2]) return [r];
  const a = Math.max(r[0], h[0]), b = Math.min(r[1], h[1]);
  return [[r[0], a, r[2], r[3]], [b, r[1], r[2], r[3]], [a, b, r[2], h[2]], [a, b, h[3], r[3]]].filter((q) => q[1] - q[0] > 0.05 && q[3] - q[2] > 0.05);
};
const cutAll = (rects, holes) => holes.reduce((rs, h) => rs.flatMap((r) => cut(r, h)), rects);

const unit = new THREE.BoxGeometry(1, 1, 1), unitEdges = new THREE.EdgesGeometry(unit).attributes.position;
const leadMat = new THREE.LineBasicMaterial({ color: '#1f2a36' });
const lineMat = new THREE.LineBasicMaterial({ color: '#1c2733', transparent: true, opacity: 0.45 });
// many boxes [x0, y0, z0, x1, y1, z1] of one colour, with their edges drawn
function boxes(list, color, { edges = true, opacity = 1 } = {}) {
  const g = new THREE.Group();
  if (!list.length) return g;
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...(opacity < 1 ? { transparent: true, opacity, depthWrite: false } : {}) });
  const m = new THREE.InstancedMesh(unit, mat, list.length), mx = new THREE.Matrix4(), ln = [];
  list.forEach(([x0, y0, z0, x1, y1, z1], i) => {
    const s = [x1 - x0, y1 - y0, z1 - z0], c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    m.setMatrixAt(i, mx.makeScale(...s).setPosition(...c));
    if (edges) for (let k = 0; k < unitEdges.count; k++) ln.push(unitEdges.getX(k) * s[0] + c[0], unitEdges.getY(k) * s[1] + c[1], unitEdges.getZ(k) * s[2] + c[2]);
  });
  m.computeBoundingSphere();
  m.castShadow = m.receiveShadow = opacity === 1;
  g.add(m);
  if (edges) g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(ln, 3)), lineMat));
  return g;
}

// The parts that have a switch of their own (the Insulation parts row, js/main.js): every piece
// and label carries its part's key in userData.part.
export const INSULATION_PARTS = [['block', 'Block'], ['coat', 'Coating'], ['water', 'Below-ground waterproofing'], ['foam', 'Wall foam'], ['strips', 'Furring strips'], ['face', 'Stone or siding'], ['board', 'Drywall'], ['walls', 'Upstairs walls'], ['roofBatts', 'Roof batts'], ['roofFoam', 'Roof foam'], ['porch', 'Porch floor'], ['labels', 'Labels']];

export function buildInsulation(root, cfg, { tag, label, M, Y, detail }) {
  const layer = new THREE.Group(), V = cfg.insulationView, bareBlock = !cfg.palette.exteriorFoam, F = cfg.palette.exteriorFoam ?? { depth: 0, furring: 0, base: 0, out: 0 }, ws = cfg.palette.wainscot;
  layer.name = 'insulation';
  root.add(layer);
  // G: the ground at the wall; FT: the top of the footing (assumed 3′ below the existing ground)
  const G = cfg.grading?.wall ?? cfg.grade, FT = cfg.grade - 28, W = cfg.roof.x1, D = cfg.roof.z1, S = F.depth + F.furring, base = G + F.base, H = cfg.height;
  const stoneTop = ws ? ws.height : -1e3, top = Math.max(H, stoneTop), siding = stoneTop < H, crossFrom = ws ? stoneTop + ws.cap : base;
  const add = (g, { part, ...info }) => { tag(g, info); g.userData.part = part; layer.add(g); return g; };
  const text = (t, x, y, z, part) => { const l = label(root, t, x, y, z, 'ins'); l.userData.part = part; return l; };

  // ---------- the first floor's block walls ----------
  const sideOf = (w) => (w.z1 - w.z0 < 20 ? (w.z0 < D / 2 ? 'N' : 'S') : w.x0 < W / 2 ? 'W' : 'E');
  const place = { N: (a0, a1, y0, y1, d0, d1) => [a0, y0, -d1, a1, y1, -d0], S: (a0, a1, y0, y1, d0, d1) => [a0, y0, D + d0, a1, y1, D + d1],
    W: (a0, a1, y0, y1, d0, d1) => [-d1, y0, a0, -d0, y1, a1], E: (a0, a1, y0, y1, d0, d1) => [W + d0, y0, a0, W + d1, y1, a1] };

  function wall(w, { from = {}, range = [-1e4, 1e4], gap = 0, rods = false, soil = false } = {}) {
    const side = sideOf(w), P = place[side], len = side === 'N' || side === 'S' ? W : D, ns = len === W, t = 7.625;
    const start = ns ? w.x0 : w.z0;
    const ops = (w.openings || []).map((o) => { const a = start + o.at, y = o.bottom ?? 0; return [a, a + o.width, y, y + o.height, o]; }).filter((o) => o[1] > range[0] && o[0] < range[1]);
    const all = !Object.keys(from).length, step = (k) => (all ? -1e4 : from[k] ?? 1e4); // where along the wall each layer begins
    const off = (n) => n * gap; // how far out layer n is pulled
    // a layer's extent along the wall: round the corners, but cut to its step and the range
    const span = (k, e) => [Math.max(-e, step(k), range[0]), Math.min(len + e, range[1])];
    const id = (s) => `${w.id} (${s})`, out = [];
    const put = (list, color, info, o) => { if (list.length) out.push(add(boxes(list, color, o), { materials: ['exteriorFoam'], ...info })); };

    // the block
    if (range[0] < -1e3 ? step('foam1') > -1e3 : true) {
      const b0 = Math.max(start, range[0]), b1 = Math.min(ns ? w.x1 : w.z1, range[1]);
      const m = blockFraming(M.cmuBlock, b1 - b0, t, cfg.blockTop ?? H, ops.map((o) => ({ start: o[0] - b0, width: o[1] - o[0], bottom: o[2], height: o[3] - o[2] })), null, FT);
      m.position.set(b0, 0, side === 'N' ? t : D); // (peeled walls run east–west)
      add(m, { part: 'block', id: id('block'), type: '1. Concrete block wall', depth: t, materials: ['cmuBlock'], notes: `The existing 8 × 8 × 16 block${cfg.blockTop ? ', 8′ high' : ' and the new courses that raise it'}. Clean it, patch it and fill the cells at the ground line before the coating goes on.` });
      if (cfg.blockTop) {
        const wood = blockTopFraming(framingMaterial(), b1 - b0, cfg.blockTop, ns ? cfg.upper.floorFraming.top - cfg.upper.floorFraming.depth : H, -t);
        wood.position.copy(m.position);
        wood.rotation.copy(m.rotation);
        add(wood, { part: 'block', id: id('framing on the block'), type: '1. Short framed wall on the block', depth: 7.25, materials: ['blockTopWall'], notes: 'From the top of the 8′ block up to the second-floor joists. Sheathed flush with the block, so the coating and the foam run straight past the joint.' });
      }
    }
    // the footing, under all of it
    const w0 = Math.max(-4, range[0]), w1 = Math.min(len + 4, range[1]);
    put([P(w0, w1, FT - 8, FT, -t - 4, 4)], COLORS.footing, { part: 'block', id: id('footing'), type: 'Existing footing', materials: undefined, notes: 'Drawn 16″ × 8″, its top about 28″ below the existing ground. ⚠ Assumed: dig a test hole to find its real size and depth.' });
    // below the ground: the membrane on the block, lapped over the footing, the drainage board
    // outside the foam, and the drain beside the footing in washed stone
    const [n0, n1] = [Math.max(0, all ? -1e4 : Math.min(step('coat'), 1e4), range[0]), Math.min(len, range[1])];
    if (n1 > n0 && !(all && step('foan1') < -1e3)) put([P(n0, n1, FT, G + 3, off(1) + 0.12, off(1) + 0.32), P(n0, n1, FT, FT + 0.3, off(1) + 0.32, off(1) + 4), P(n0, n1, FT - 8, FT, off(1) + 4, off(1) + 4.25)], COLORS.membrane, { part: 'water', id: id('membrane'), type: 'Waterproof membrane, 60 mil', materials: ['belowGrade'], notes: 'On all the block that ends up below the ground, over the coating: from 3″ above the ground down to the footing, over a sloped mortar cove, across the top of the footing and down its side. Primed, rolled on tight, the laps and corners doubled.' });
    const [q0, q1] = span('strips', F.depth);
    if (q1 > q0) {
      put([P(q0, q1, FT, G, F.depth + off(4), F.depth + 0.44 + off(4))], COLORS.dimple, { part: 'water', id: id('drainage board'), type: 'Drainage board, dimpled', materials: ['belowGrade'], notes: 'A dimpled plastic sheet with filter fabric on its soil side. Water runs down behind the fabric to the drain instead of pressing on the wall, and the sheet protects the foam when the soil goes back.' });
      const [px0, , pz0, px1, , pz1] = P(q0, q1, 0, 0, 7.25 + off(4), 7.25 + off(4)), pl = q1 - q0, pipe = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, pl, 20).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: COLORS.pipe, roughness: 0.6 }));
      pipe.position.set((px0 + px1) / 2, FT - 6.75, (pz0 + pz1) / 2);
      if (!ns) pipe.rotation.y = Math.PI / 2;
      add(pipe, { materials: ['belowGrade'], part: 'water', id: id('footing drain'), type: 'Footing drain, 4″ perforated pipe', materials: ['belowGrade'], notes: 'Beside the footing, all the way round, holes down, falling at least ⅛″ per foot to daylight downhill, or to a sump if the site is too flat. With a cleanout at two corners. Roof downspouts go in their own solid pipe. ⚠ Outlet to be found on site.' });
      put([P(q0, q1, FT - 11, FT + 4, 4.3 + off(4), 16 + off(4))], COLORS.gravel, { part: 'water', id: id('drain stone'), type: 'Washed stone in filter fabric', materials: ['belowGrade'], notes: 'About 12″ wide round the pipe, wrapped in fabric so the soil cannot clog it.' }, { opacity: 0.28 });
    }
    // the coating
    let [a0, a1] = span('coat', 0);
    if (!all && a1 > a0) put(cutAll([[a0, a1, FT, H]], ops).map((r) => P(...r, off(1) - 0.02, off(1) + 0.12)), COLORS.coat, { part: 'coat', id: id('coating'), type: '2. Waterproof, airtight coating', notes: 'Fluid-applied to the whole face of the block and turned into every opening, from the footing up. This is the wall\'s air and water barrier.' }, { edges: gap > 0 });

    // the foam: two layers of 4 × 8 boards laid on their sides, seams staggered; XPS from
    // 12″ above the ground down, and a separate strip at the ground
    const courses = (k, n, d0, y0, y1, first, shift, lap) => {
      const [f0, f1] = span(k, lap), list = [];
      for (let y = y0, row = 0; y < y1 - 0.1; row++) {
        const yy = Math.min(y1, row ? y + 48 : y + first);
        for (let a = -96 + shift + (row % 2) * 48; a < f1; a += 96) {
          const l = Math.max(a, f0), r = Math.min(a + 96, f1);
          if (r - l > 0.1) list.push(...cutAll([[l, r, y, yy]], ops));
        }
        y = yy;
      }
      return { list, rects: list.map((r) => P(...r, d0 + off(n), d0 + BOARD + off(n))), f0, f1 };
    };
    const line = G + 12, xps = 'XPS is used here because polyiso soaks up water.';
    for (const [k, n, d0, first, shift, lap, color, ord] of [['foam1', 2, 0, 48, 0, ns ? BOARD : 0, COLORS.foam1, 'first'], ['foam2', 3, BOARD, 24, 40, ns ? BOARD : F.depth, COLORS.foam2, 'second']]) {
      const f = courses(k, n, d0, line, top, first, shift, lap);
      if (f.f1 <= f.f0) continue;
      const num = n + 1, dd = [d0 + off(n), d0 + BOARD + off(n)];
      put(f.rects, color, { part: 'foam', id: id(`foam, ${ord} layer`), type: `${num}. Rigid foam, ${ord} 1½″ layer`, depth: BOARD, notes: `Foil-faced polyiso boards, 4′ × 8′, laid on their sides${n === 3 ? ', every seam at least 8″ from the seams of the layer behind it, and all its seams taped. The two layers come to about R-17' : ', tight to the coating, held by a few fasteners until the furring clamps it'}. The layers lap each other at the corners.` });
      put(cutAll([[f.f0, f.f1, FT, G], [f.f0, f.f1, base, line]], ops).map((r) => P(...r, ...dd)), COLORS.xps, { part: 'foam', id: id(`XPS, ${ord} layer`), type: 'XPS foam near and below the ground', notes: `From 12″ above the ground down to the footing. ${xps}` });
      put(cutAll([[f.f0, f.f1, G, base]], ops).map(([p, q, y0, y1]) => P(p, q, y0 + 0.4, y1 - 0.4, ...dd)), '#f2c9d4', { part: 'foam', id: id('inspection strip'), type: 'Removable strip for termite inspection', height: F.base, notes: 'The 7¾″ of foam above the ground is not fixed: take off the metal cover, lift the strip out and check the block.' });
      if (n === 3) { // tape over the outer seams
        const tape = [], face = dd[1];
        const seen = new Set();
        for (const [l, r, y0, y1] of f.list) for (const s of [[l - 1.25, l + 1.25, y0, y1], [l, r, y0 - 1.25, y0 + 1.25]]) { const key = s.map((v) => v.toFixed(1)).join(); if (!seen.has(key) && s[0] >= f.f0 && s[2] > base) { seen.add(key); tape.push(...cutAll([s], ops)); } }
        put(tape.map((r) => P(...r, face, face + 0.05)), COLORS.tape, { part: 'foam', id: id('tape'), type: 'Foil tape', notes: 'Over every seam of the outer layer.' }, { edges: false });
      }
    }

    // the vertical strips, one each side of every opening and one across its head and sill
    const [s0, s1] = span('strips', F.depth);
    const d3 = F.depth + off(4), d4 = S + off(4);
    if (s1 > s0) {
      const jamb = [], cross = [], g1 = 0.5;
      for (const [p, q, y0, y1] of ops) {
        jamb.push([p - STRIP, p, y0 > 0 ? y0 - STRIP - g1 : base, y1 + STRIP + g1], [q, q + STRIP, y0 > 0 ? y0 - STRIP - g1 : base, y1 + STRIP + g1]);
        cross.push([p + g1, q - g1, y1, y1 + STRIP], [p + g1, q - g1, y0 - STRIP, y0]);
      }
      const holes = ops.map(([p, q, y0, y1]) => [p - STRIP - 0.05, q + STRIP + 0.05, y0 - STRIP - g1, y1 + STRIP + g1]);
      const common = [];
      for (let a = -F.depth; a < len + F.depth; a += 16) common.push([a, a + STRIP, base, top]);
      common.push([len + F.depth - STRIP, len + F.depth, base, top]);
      const keep = (r) => r[0] >= s0 - 0.01 && r[1] <= s1 + 0.01;
      const strips = [...cutAll(common.filter(keep), holes).filter((r) => r[1] - r[0] > 1.5), ...jamb.filter(keep)];
      put(strips.map((r) => P(...r, d3, d4)), COLORS.strip, { part: 'strips', id: id('furring'), type: '5. Vertical furring, 1×4 pressure-treated', width: STRIP, depth: F.furring, notes: `At 16″ on centre, with one down each side of every opening and one at each corner. Screwed through the foam into the block every ${siding && !ws ? 24 : 16}″, the ends within 3″. The ¾″ between the strips drains any water that gets behind the facing and lets it dry. ⚠ Screw size and spacing to be engineered.` });
      put(cross.filter(keep).map((r) => P(...r, d3, d4)), COLORS.strip, { part: 'strips', id: id('furring at openings'), type: 'Furring across the head and sill', notes: 'Held ½″ short of the side strips so the gap still drains and breathes.' });
      put(cutAll([[s0, s1, base, base + 1], [s0, s1, top - 1, top]], [...ops, ...strips.map((r) => [r[0], r[1], base, top])]).map((r) => P(...r, d3 + 0.05, d4 - 0.05)), COLORS.screen, { part: 'strips', id: id('insect screen'), type: 'Insect screen', notes: 'Closes the bottom and the top of the gap to insects and lets air and water through.' }, { edges: false });
      // the screws: heads on the strips (and, pulled apart, their whole length)
      const heads = [], shafts = [], every = siding && !ws ? 24 : 16;
      for (const [p, q, y0, y1] of strips) {
        const n = Math.max(1, Math.round((y1 - y0 - 6) / every)), m = (p + q) / 2;
        for (let i = 0; i <= n; i++) {
          const y = y0 + 3 + ((y1 - y0 - 6) * i) / n;
          heads.push(P(m - 0.45, m + 0.45, y - 0.45, y + 0.45, d4, d4 + 0.12));
          if (rods) shafts.push(P(m - 0.13, m + 0.13, y - 0.13, y + 0.13, -1.5, d4));
        }
      }
      put(heads, COLORS.screw, { part: 'strips', id: id('screws'), type: 'Masonry screws', notes: '¼″ coated masonry screws, about 5½″ long: through ¾″ of strip and 3″ of foam, 1¼″ or more into the block. ⚠ Size, spacing and the block\'s holding strength to be engineered or pull-tested.' }, { edges: false });
      put(shafts, '#7b848b', { part: 'strips', id: id('screws'), type: 'Masonry screws', notes: 'Each one goes through the strip and both layers of foam into the block.' }, { edges: false });
    }

    // vertical siding needs something to nail to across the strips: a second layer, level
    const X0 = S + off(5), [c0, c1] = span('cross', S);
    if (siding && c1 > c0) {
      const rows = [];
      const place1 = (y) => rows.push([c0, c1, y, y + STRIP]);
      for (let y = crossFrom; y < H - STRIP - 6; y += 24) place1(y);
      place1(H - STRIP);
      const around = ops.flatMap(([p, q, y0, y1]) => [[p - STRIP, q + STRIP, y1, y1 + STRIP], [p - STRIP, q + STRIP, y0 - STRIP, y0]]).filter((r) => r[0] >= c0 && r[2] > base);
      put([...cutAll(rows, [...ops, ...around]), ...around].map((r) => P(...r, X0, X0 + F.furring)), COLORS.cross, { part: 'strips', id: id('cross furring'), type: '6. Horizontal furring, 1×4', width: STRIP, depth: F.furring, notes: 'At 24″ on centre, screwed to the vertical strips. The siding\'s boards run up and down, so they need level strips to nail to; the vertical strips behind keep the gap open so water still drains.' });
    }
    // cement board behind the stone
    const [b0, b1] = span('board', S);
    if (ws && b1 > b0) {
      const list = [];
      for (let y = base, r = 0; y < stoneTop - 0.1; y += 36, r++) for (let a = -60 + (r % 2) * 30; a < b1; a += 60) { const l = Math.max(a, b0), q = Math.min(a + 60, b1); if (q - l > 0.1) list.push(...cutAll([[l, q, y, Math.min(y + 36, stoneTop)]], ops)); }
      put(list.map((r) => P(...r, S + off(5), S + 0.5 + off(5))), COLORS.board, { part: 'face', id: id('cement board'), type: '6. Cement board, ½″', notes: 'Screwed to the strips, joints staggered, taped and covered with a water barrier, lath and scratch coat as the stone maker asks.' });
    }
    // the facing
    const [f0, f1] = span('face', F.out), faced = f1 > f0, cap = [];
    if (faced) {
      const skin = (rects, d0, d1, mat, info) => {
        const g = new THREE.Group();
        for (const r of rects) {
          const [x0, y0, z0, x1, y1, z1] = P(...r, d0, d1), m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
          m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
          const p = m.geometry.attributes.position, nr = m.geometry.attributes.normal, uv = m.geometry.attributes.uv;
          for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + m.position.x + (Math.abs(nr.getX(i)) > 0.5 ? p.getZ(i) : 0), p.getY(i) + m.position.y + (Math.abs(nr.getY(i)) > 0.5 ? p.getZ(i) : 0));
          m.castShadow = m.receiveShadow = true;
          g.add(m);
        }
        add(g, info);
      };
      if (ws) {
        const d = S + 0.5 + off(6), d1 = S + 2 + off(6);
        skin(cutAll([[Math.max(f0, -(S + 2)), f1, base, stoneTop]], ops), d, d1, M.wainscot, { part: 'face', id: id('stone'), type: '7. Thin stone veneer', materials: cfg.surfaces?.masonry, notes: 'Thin stacked stone, 15 lb per sq ft or less, set in mortar on the scratch coat.' });
        cap.push(P(f0, f1, stoneTop, stoneTop + ws.cap, off(6), S + 3.5 + off(6)));
      }
      if (siding) {
        skin(cutAll([[f0, f1, crossFrom, H]], ops), S + F.furring + off(6), F.out + off(6), M.cmuOut, { part: 'face', id: id('siding'), type: '7. Vertical siding', materials: cfg.surfaces?.masonry, notes: 'Nailed to the level strips.' });
        cap.push(P(f0, f1, H, H + 0.75, off(6), F.out + 0.75 + off(6)));
      }
      put(cap, ws?.capColor || '#9a9d9f', { part: 'face', id: id('cap'), type: 'Sloped, flashed cap', notes: 'Covers the top of the layers where the wall steps back to the second floor. The flashing turns up behind the siding above.' });
    }
    // the metal cover over the inspection strip, and the lining of each opening
    const [m0, m1] = span('strips', F.depth);
    if (m1 > m0) put([P(m0, m1, G - 2, base, F.depth + off(4), S + off(4))], COLORS.cover, { part: 'strips', id: id('metal cover'), type: 'Metal cover, removable', notes: 'Screwed on over the inspection strip. It keeps out rodents and the string trimmer.' });
    const lined = ops.filter((o) => o[0] >= step('foam2') && o[0] > range[0] && o[1] < range[1]).flatMap(([p, q, y0, y1]) => {
      const e = gap ? off(3) + F.depth : faced && p >= f0 ? F.out : S;
      return [[p, p + 0.75, y0, y1], [q - 0.75, q, y0, y1], [p + 0.75, q - 0.75, y1 - 0.75, y1], ...(y0 > 0 ? [[p + 0.75, q - 0.75, y0, y0 + 0.75]] : [])].map((r) => P(...r, -t, e));
    });
    if (!gap) put(lined, COLORS.buck, { part: 'strips', id: id('opening linings'), type: 'Lining round each opening', notes: 'Treated wood or metal box from the block out to the finished face; the window sits at the block\'s outside edge and the foam laps its frame. Flash the head and the sill.' });
    if (soil) put([P(range[0] - 14, range[1] + 14, FT - 11, G, 0, off(6) + 26)], COLORS.soil, { id: 'Ground', type: 'Ground, 12″ below the subfloor', materials: undefined }, { opacity: 0.22 });
    return { off };
  }

  const outside = cfg.walls.filter((w) => w.exterior), north = outside.find((w) => sideOf(w) === 'N');
  const faceName = ws ? (siding ? 'Siding, stone at the base' : 'Thin stone') : 'Siding';
  const sixth = ws ? (siding ? 'Level 1×4 strips; cement board behind the stone' : '½″ cement board') : 'Level 1×4 strips at 24″';
  // a label with a line to its layer, on one side of the line (side: 0 west, 1 east)
  const callout = (t, x, y, z, from, part, side = 0) => {
    text(t, x, y, z, part).center.set(side, 0.5);
    const lead = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, y, z), new THREE.Vector3(x, from, z)]), leadMat);
    Object.assign(lead.userData, { part, leader: true });
    layer.add(lead);
  };
  const names = ['1. Block', '2. Waterproof, airtight coating', '3. Foam, first 1½″ layer', '4. Foam, second 1½″ layer, seams offset and taped', '5. 1×4 strips at 16″, screwed into the block', `6. ${sixth}`, `7. ${faceName}`];
  const keys = ['block', 'coat', 'foam', 'foam', 'strips', siding ? 'strips' : 'face', 'face'];
  if (detail) {
    const [r0, r1] = V.sample, from = V.steps, gap = 11;
    root.children.forEach((c) => { if (c !== layer && !c.isCSS2DObject) c.visible = false; }); // (just the piece of wall)
    wall(north, { from, range: V.sample, gap, rods: true, soil: true });
    // each label over the part of its layer that shows, stepping up toward the finished face
    const starts = [r0, from.coat, from.foam1, from.foam2, from.strips, from.cross ?? from.board, from.face];
    names.forEach((t, i) => callout(t, starts[i] + 7, top + 12 + i * 11, -(i * gap + 1), top - 3, keys[i]));
    callout(`Screws through strip and foam, every ${ws ? 16 : 24}″`, from.strips + 5, FT - 20, -(4 * gap + 5), base + 4, 'strips');
    callout('Removable strip, to check for termites', from.foam2 + 8, FT - 32, -(3 * gap + 3), G + 3, 'foam');
    callout('XPS foam from 12″ above the ground down', from.foam1 + 8, FT - 44, -(2 * gap + 2), G + 9, 'foam');
    callout('Waterproof membrane, below ground', from.coat + 6, FT - 56, -(gap + 1), FT + 30, 'water');
    callout('Drainage board', from.strips + 40, FT - 20, -(4 * gap + 5), FT + 30, 'water', 1);
    callout('4″ footing drain in washed stone', from.strips + 74, FT - 32, -(4 * gap + 18), FT - 6, 'water', 1);
    return layer;
  }
  // the block left bare (no palette.exteriorFoam): just the block, and the short framed wall on
  // it with batts between its studs
  // (with cfg.insideFoam: its foam, strips and drywall inside, the north wall's peeled back
  // from the west so each shows from outside: V.inside, where the block, foam and strips stop)
  const bareWall = (w) => {
    const side = sideOf(w), ns = side === 'N' || side === 'S', t = 7.625, a0 = ns ? w.x0 : w.z0, L = (ns ? w.x1 : w.z1) - a0, y1 = ns ? cfg.upper.floorFraming.top - cfg.upper.floorFraming.depth : H;
    const at = { N: [a0, t, 0], S: [a0 + L, D - t, Math.PI], W: [t, a0 + L, Math.PI / 2], E: [W - t, a0, -Math.PI / 2] }[side]; // (its inside face; its outside at -t)
    const flip = side === 'S' || side === 'W', put = (m) => { m.position.set(at[0], 0, at[1]); m.rotation.y = at[2]; return m; };
    const ops = (w.openings || []).map((o) => ({ start: flip ? L - o.at - o.width : o.at, width: o.width, bottom: o.bottom ?? 0, height: o.height }));
    const LN = cfg.insideFoam, [kb, kf, ks] = side === 'N' && LN && V.inside ? V.inside : [L, L, L];
    const upTo = (k) => ops.filter((o) => o.start < k).map((o) => ({ ...o, width: Math.min(o.width, k - o.start) }));
    add(put(blockFraming(M.cmuBlock, kb, t, cfg.blockTop ?? H, upTo(kb), null, FT)), { part: 'block', id: `${w.id} (block)`, type: 'Concrete block wall, bare outside', depth: t, materials: ['cmuBare'], notes: LN ? 'Bare outside, insulated inside.' : 'No insulation, inside or out.' });
    if (LN) {
      const lo = ns ? t : 0, hi = L - lo, CH = cfg.ceilingHeight ?? 108, foot = cfg.slabWork?.top ?? 0; // the foam and strips stand on the slab, under the finished floor
      const holes = ops.map((o) => [o.start, o.start + o.width, o.bottom || foot, o.bottom + o.height]);
      const list = [];
      for (let y = foot; y < CH; y += 48) for (let x = lo - (Math.round(y / 48) % 2 ? 48 : 0); x < Math.min(hi, kf); x += 96) { const a = Math.max(lo, x), b = Math.min(x + 95.8, hi, kf); if (b - a > 0.2) list.push(...cutAll([[a, b, y, Math.min(y + 47.8, CH)]], holes)); }
      add(put(boxes(list.map(([a, b, y0, y1]) => [a, y0, 0.05, b, y1, LN.depth]), COLORS.foam1)), { part: 'foam', id: `${w.id} (foam, inside)`, type: '2. Rigid foam, inside the block', depth: LN.depth, materials: ['insideFoam'], notes: '2″ foil-faced polyiso boards, 4′ × 8′, about R-13, tight to the block, every seam and edge taped and sealed.' });
      const strips = [];
      for (let x = lo + 0.5; x < Math.min(hi, ks) - 2.5; x += 16) strips.push(...cutAll([[x, x + 2.5, foot, CH]], holes));
      for (const [a, b, y0, y1] of holes) if (b < ks) strips.push([a - 2.5, b + 2.5, y1, Math.min(CH, y1 + 2.5)], ...(y0 > 0 ? [[a - 2.5, b + 2.5, y0 - 2.5, y0]] : []));
      add(put(boxes(strips.map(([a, b, y0, y1]) => [a, y0, LN.depth + 0.02, b, y1, LN.depth + LN.strap]), COLORS.strip)), { part: 'strips', id: `${w.id} (strips, inside)`, type: '3. 1×3 strips at 16″', depth: LN.strap, materials: ['insideFoam'], notes: 'Fastened through the foam into the block with ¼″ × 4″ flat-head masonry screws every 16″ (1¼″ into the block, at mid-block, clear of the joints), with more strips round each opening. ⚠ Try a few screws in the old block first.' });
      const z0 = LN.depth + LN.strap;
      add(put(boxes(cutAll([[lo, hi, foot + 0.5, CH]], holes).map(([a, b, y0, y1]) => [a, y0, z0 + 0.02, b, y1, z0 + LN.board]), '#e9e7e1', { edges: false })), { part: 'board', id: `${w.id} (drywall)`, type: '4. Drywall, ½″', depth: LN.board, materials: ['insideFoam'], notes: 'Screwed to the strips, held ½″ up off the slab so it cannot soak up damp. It also protects the foam from fire, which the code requires.' });
    }
    if (!cfg.blockTop) return;
    add(put(blockTopFraming(framingMaterial(), L, cfg.blockTop, y1, -t)), { part: 'block', id: `${w.id} (framing on the block)`, type: 'Short framed wall on the block', depth: 7.25, materials: ['blockTopWall'] });
    const fill = [];
    for (let x = 1.5; x < L - 3; x += 16) fill.push([x + 0.1, cfg.blockTop + 1.6, -t + 0.4, Math.min(x + 14.4, L - 1.6), y1 - 3.1, -t + 7.2]);
    add(put(boxes(fill, COLORS.wall)), { part: 'walls', id: `${w.id} (batts on the block)`, type: 'Batts in the short wall', materials: ['wallBatts'], notes: 'Batts between the 2×8 studs, and more in the ends of the joist bays above.' });
  };
  const open = { foam1: -1e4, foam2: -1e4, strips: -1e4, ...(siding ? { cross: -1e4 } : {}) }; // the other walls: up to the strips
  if (bareBlock) {
    outside.forEach(bareWall);
    const sl = cfg.slabWork; // the slab the foam stands on: the block runs on down past it to the footing
    if (sl) {
      add(boxes([[sl.x0 + 0.05, sl.top - sl.t, sl.z0 + 0.05, sl.x1 - 0.05, sl.top, sl.z1 - 0.05]], '#b9b7b0'), { part: 'block', id: 'Existing slab', type: 'Concrete slab on the ground', depth: sl.t, materials: ['concreteSlab'], notes: 'The inside foam runs down to the slab and is sealed to it. The block carries on below, to the footing. The slab itself has no insulation; foam against its outside edge, 2′ down, would cut the heat it loses.' });
      callout('Existing slab: the foam stands on it', 300, sl.top - 2, sl.z0, G + 24, 'block', 1);
    }
    if (cfg.insideFoam && V.inside) {
      const [kb, kf, ks] = V.inside;
      [['1. Block, bare outside', 14, 0, 'block'], ['2. 2″ foam inside the block, about R-13', kb + 14, 7.6, 'foam'], ['3. 1×3 strips at 16″', kf + 14, 9.7, 'strips'], ['4. ½″ drywall', ks + 14, 10.4, 'board']]
        .forEach(([t, x, z, part], i) => callout(t, x, FT - 12 - (3 - i) * 9, -14, G + 12, part, 1));
    } else text('First floor: bare block, not insulated', W * 0.62, 50, -4, 'block');
  } else {
  for (const w of outside) wall(w, { from: w === north ? V.peel : open });
  const px = V.peel, starts = [0, px.coat, px.foam1, px.foam2, px.strips, Math.min(px.cross ?? 1e4, px.board ?? 1e4), px.face];
  names.forEach((t, i) => callout(t, starts[i] + 14, FT - 18 - (6 - i) * 5, -18, G + 16, keys[i], 1));
  callout('Membrane, drainage board and footing drain, all the way round', W - 6, FT - 26, -18, FT + 14, 'water', 1);
  }

  // ---------- the second floor: batts between the 2×6 studs ----------
  const U = cfg.upper, R = cfg.roof, gg = gableGeometry(R), batts = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: COLORS.wall, roughness: 1 });
  for (const w of U.walls.filter((q) => q.exterior && !q.bothOut)) {
    const ns = w.z1 - w.z0 < 20, a0 = ns ? w.x0 : w.z0, a1 = ns ? w.x1 : w.z1, n = ns ? w.z0 : w.x0;
    const topAt = (a) => (ns ? Y + U.height - 3 + (R.foam?.raise ?? 0) : Math.max(Y + U.height - 3 + (R.foam?.raise ?? 0), gg.h(a) - 11.5));
    const holes = (w.openings || []).map((o) => [a0 + o.at - 3, a0 + o.at + o.width + 3, Y + (o.bottom ? o.bottom - 1.5 : 0), Y + (o.bottom ?? 0) + o.height + HEAD]);
    for (let a = a0 + 1.5; a < a1 - 2; a += 16) {
      const e = Math.min(a + 14.5, a1 - 1.5), low = Math.min(topAt(a), topAt(e)), mid = ns ? low : Math.max(topAt(a), topAt(e));
      cutAll([[a, e, Y + 1.5, low]], holes).forEach(([p, q, y0, y1]) => {
        if (q - p < 1) return;
        const tip = y1 === low && mid - low > 0.5 && !holes.some((h) => h[3] > low && h[0] < q && h[1] > p); // the raked top of a gable bay
        const s = new THREE.Shape([[p, y0], [q, y0], [q, tip ? topAt(q) : y1], [p, tip ? topAt(p) : y1]].map(([x, y]) => new THREE.Vector2(x, y)));
        const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 5.5, bevelEnabled: false }), wallMat);
        if (ns) m.position.z = n + 0.5; else { m.rotation.y = -Math.PI / 2; m.position.x = n + 6; }
        m.castShadow = m.receiveShadow = true;
        batts.add(m);
      });
    }
  }
  add(batts, { part: 'walls', id: 'Second floor walls', type: 'Batts between the studs, R-21', depth: 5.5, materials: ['wallBatts'], notes: `5½″ batts filling the 2×6 walls${gg.split ? ', and the solid parts of the clerestory wall' : ''}, with an airtight layer on the room side. ⚠ An assumption: the code may also ask for 1″ or more of foam over the studs; ask the inspector.` });

  // ---------- the roof: batts between the 2×10 rafters, foam under them ----------
  // (three bays of the north slope are left without batts, to show the rafters and the foam)
  const u0 = Math.min(...U.walls.filter((q) => q.exterior && !q.bothOut).map((q) => (q.z1 - q.z0 < 20 ? 1e4 : q.x0))), list = [], batt = R.batts?.depth ?? 8.25, c = 0.6 + 0.75 + (R.rafterDepth - batt / 2);
  const bare = u0 + 48, sec = Math.hypot(1, R.pitch), n3 = [gg.along[0], 0, gg.along[1]], foam = [], rafters = [], cR = 0.6 + 0.75 + R.rafterDepth / 2;
  for (let u = gg.u0 + 0.75; u < gg.u1 - 4; u += R.rafterSpacing) {
    const a = Math.max(u + 0.75, u0), b = Math.min(u + R.rafterSpacing - 0.75, gg.u1 - 1.5);
    if (b - a < 2) continue;
    for (const q of gg.slopes) {
      if (R.foam && q.out < 0 && b <= bare) { rafters.push([gg.P(b + 0.75, q.h(q.wall) - cR, q.wall), gg.P(b + 0.75, q.h(gg.vm) - cR, gg.vm), n3, 1.5, R.rafterDepth]); continue; }
      const ends = [Math.min(q.wall, gg.vm - q.out * -2.75), Math.max(q.wall, gg.vm - q.out * -2.75)];
      let runs = [ends];
      for (const [x0, z0, x1, z1] of U.skylights || []) if (x0 < b && x1 > a) runs = runs.flatMap(([p, r]) => (z1 <= p || z0 >= r ? [[p, r]] : [[p, z0 - 1.5], [z1 + 1.5, r]]));
      for (const [p, r] of runs) if (r - p > 2) list.push([gg.P((a + b) / 2, q.h(p) - c, p), gg.P((a + b) / 2, q.h(r) - c, r), [gg.along[0], 0, gg.along[1]], b - a, batt]);
    }
  }
  if (R.foam) {
    let d = cR + (R.rafterDepth / 2) * sec; // the rafters' undersides, measured plumb from the roof surface
    R.foam.layers.forEach((t, i) => {
      const boards = [], mid = d + (t / 2) * sec;
      for (const q of gg.slopes) {
        const [p, r] = [q.wall - q.out * 6.5, gg.vm].sort((x, y) => x - y), rects = [];
        for (let a = u0 + 6.5 - (i ? 24 : 0); a < gg.u1 - 6.5; a += 48) for (let z = p - (i ? 48 : 0); z < r; z += 88) rects.push([Math.max(a, u0 + 6.5), Math.min(a + 47.8, gg.u1 - 6.5), Math.max(z, p), Math.min(z + 87.8, r)]);
        for (const [x0, x1, z0, z1] of cutAll(rects.filter((s) => s[1] > s[0] && s[3] > s[2]), (U.skylights || []).map(([x0, z0, x1, z1]) => [x0 - 1, x1 + 1, z0 - 1, z1 + 1]))) boards.push([gg.P((x0 + x1) / 2, q.h(z0) - mid, z0), gg.P((x0 + x1) / 2, q.h(z1) - mid, z1), n3, x1 - x0, t]);
      }
      add(memberMesh(new THREE.MeshStandardMaterial({ color: i ? COLORS.foam2 : COLORS.foam1, roughness: 0.85 }), boards, 'roof foam'), { part: 'roofFoam', id: `Roof foam, layer ${i + 1}`, type: `Rigid foam under the rafters, ${t === 2 ? '2″' : '1½″'} layer`, depth: t, materials: ['roofFoam'], notes: `Foil-faced polyiso, 3½″ in two layers (about R-20), seams staggered; the inside layer's seams are taped, which makes it the airtight layer. It runs unbroken under the rafters, which the batts can't cover, and laps the ridge beam and the tops of the walls. 1×3 strapping at 16″ and the drywall screw through it into the rafters. ⚠ It must be covered by the drywall for fire safety.` });
      d += t * sec;
    });
    add(memberMesh(new THREE.MeshStandardMaterial({ color: '#d9b98a', roughness: 0.85 }), rafters, 'rafters'), { part: 'roofBatts', id: 'Rafters', type: '2×10 rafters at 16″', materials: ['roofFraming'], notes: 'Shown bare here, without the batts between them, so the foam under them can be seen.' });
    text('Batts left out here to show what is under them', u0 + 26, gg.slopes[0].h(28), 28, 'roofBatts');
  }
  add(memberMesh(new THREE.MeshStandardMaterial({ color: COLORS.roof, roughness: 1 }), list, 'roof batts'), { part: 'roofBatts', id: 'Roof', type: 'High-density batts between the rafters, R-30', depth: batt, materials: R.battsMaterial ?? ['roofBatts'], notes: R.batts ? 'R-30 batts, 9½″ thick, between 2×12 rafters, with a 1¾″ vent gap over them from the eaves to the ridge. No foam under them. About R-27 counting the rafters. ⚠ Ask the inspector to accept R-30: the current codes ask for more under most vaulted ceilings.' : '8¼″ batts in the 2×10 rafters, with a 1″ vent gap over them from the eaves to the ridge, cut round the skylights. With the 3½″ of foam under the rafters the roof comes to about R-50. ⚠ The skylights\' wells need foam round them too. Confirm the amount with the inspector.' });

  // ---------- the porch floor over the heated rooms below ----------
  const J = U.floorFraming, porch = [];
  if (u0 > 20 && J) for (let x = J.x0 + 0.75; x < u0 - 1; x += J.spacing) porch.push([x + 0.8, J.top - J.depth + 0.2, J.z0, Math.min(x + J.spacing - 0.8, u0 + 6), J.top - 0.9, J.z1]);
  if (porch.length) {
    add(boxes(porch, COLORS.floor), { part: 'porch', id: 'Porch floor', type: 'Batts between the joists, R-38', depth: 10.25, materials: ['floorBatts'], notes: '10¼″ batts between the 2×12 joists where the open porch is over heated rooms (bedroom 1 and bath 1), under a waterproof deck. ⚠ The porch floor acts as a roof here: its waterproofing and venting are still to be designed.' });
    text('Porch floor: R-38 batts', 75, Y, 70, 'porch');
  }
  if (cfg.crawl) text('Crawl space is inside the insulation', -8, -20, 130);
  text('Second floor walls: R-21 batts', (u0 + W) / 2 - 20, Y + 50, -2, 'walls');
  text(`Roof: R-30 batts${R.foam ? ' + R-20 foam, about R-50' : ''}`, (u0 + W) / 2 + 40, gg.slopes[0].h(90), 90, 'roofBatts');
  return layer;
}
