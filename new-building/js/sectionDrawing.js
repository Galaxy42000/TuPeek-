import * as THREE from 'three';
import { gableGeometry } from './roofBuilder.js';
import { inks, textMesh } from './elevationDims.js';
import { fmtFt, fmtIn } from './units.js';

// The blueprint's two cross sections (Section A: west to east, Section B: north to south),
// drawn flat from the config the model is built from, with every layer of the walls, floors
// and roof, dimensions, and enlarged details of the walls underneath. For a house whose config
// has `sections` (version 12: block on a slab, insulated inside, a framed floor over it).
//   cfg.sections = { ew: z of the east–west cut, ns: x of the north–south cut }
// Inches, y up from the finished first floor; across the sheet, plan x (A) or z (B).

const TXT = { dim: 6, note: 5, room: 7, title: 9 }, GAP = 17;
const fig = (v) => (v < 12 ? fmtIn(v).replace(/^0(?=[^″])/, '') : fmtFt(v));
const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];

// Collects a drawing, then makes it into meshes. `view(s, ox, oy)` sets the scale and place of
// what is drawn next; lettering and dimension offsets are in sheet inches whatever the scale.
class Pen {
  constructor() {
    Object.assign(this, { beyond: [], fills: [], light: [], thin: [], heavy: [], words: [], s: 1, ox: 0, oy: 0 });
    this.area = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  }
  view(s, ox, oy) { Object.assign(this, { s, ox, oy }); }
  p([u, y]) { return [this.ox + u * this.s, this.oy + y * this.s]; }
  cover([x, y]) { const a = this.area; a.x0 = Math.min(a.x0, x); a.x1 = Math.max(a.x1, x); a.y0 = Math.min(a.y0, y); a.y1 = Math.max(a.y1, y); }
  raw(to, a, b) { this[to].push(a, b); this.cover(a); this.cover(b); }
  line(to, ...pts) { for (let i = 1; i < pts.length; i++) this.raw(to, this.p(pts[i - 1]), this.p(pts[i])); }
  loop(to, pts) { this.line(to, ...pts, pts[0]); }
  dashed(to, a, b, on = 5, off = 3) {
    const [p, q] = [this.p(a), this.p(b)], L = Math.hypot(q[0] - p[0], q[1] - p[1]), at = (t) => [p[0] + ((q[0] - p[0]) * t) / L, p[1] + ((q[1] - p[1]) * t) / L];
    for (let t = 0; t < L; t += on + off) this.raw(to, at(t), at(Math.min(L, t + on)));
  }
  // lines at an angle across a shape, `gap` sheet inches apart
  hatch(pts, deg, gap, to = 'light') {
    const P = pts.map((q) => this.p(q)), a = (deg * Math.PI) / 180, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
    const on = P.map((q) => q[0] * n[0] + q[1] * n[1]);
    for (let k = Math.ceil(Math.min(...on) / gap) * gap + 0.01; k < Math.max(...on); k += gap) {
      const hits = [];
      P.forEach((q, i) => { const j = (i + 1) % P.length, u = on[i], v = on[j]; if (u < k !== v < k) { const t = (k - u) / (v - u), r = P[j]; hits.push((q[0] + (r[0] - q[0]) * t) * d[0] + (q[1] + (r[1] - q[1]) * t) * d[1]); } });
      hits.sort((x, y) => x - y);
      for (let i = 0; i + 1 < hits.length; i += 2) this.raw(to, [n[0] * k + d[0] * hits[i], n[1] * k + d[1] * hits[i]], [n[0] * k + d[0] * hits[i + 1], n[1] * k + d[1] * hits[i + 1]]);
    }
  }
  // something the cut goes through: filled with the paper color, outlined heavily
  cut(pts, kind, weight = 0.8) {
    this.fills.push(pts.map((q) => this.p(q)));
    pts.forEach((q, i) => this.heavy.push([this.p(q), this.p(pts[(i + 1) % pts.length]), weight]));
    pts.forEach((q) => this.cover(this.p(q)));
    if (kind === 'block') { this.hatch(pts, 45, 5); this.hatch(pts, 45, 5.001 * 1.25); }
    if (kind === 'foam') { this.hatch(pts, 45, 2.2); this.hatch(pts, -45, 2.2); }
    if (kind === 'concrete') this.hatch(pts, 60, 7);
    if (kind === 'gypsum') this.hatch(pts, 45, 3);
    if (kind === 'wood') { this.line('light', pts[0], pts[2]); this.line('light', pts[1], pts[3]); }
    if (kind === 'grain') this.hatch(pts, 0, 3);
  }
  // insulation batts: a wavy line filling the strip from a to b, `across` its thickness [du, dy]
  batts(a, b, across) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), D = Math.hypot(...across), n = Math.max(1, Math.round(L / (D * 0.55))), N = n * 12, pts = [];
    for (let i = 0; i <= N; i++) { const t = i / N, w = 0.5 - 0.46 * Math.cos(t * n * 2 * Math.PI); pts.push([a[0] + (b[0] - a[0]) * t + across[0] * w, a[1] + (b[1] - a[1]) * t + across[1] * w]); }
    this.line('light', ...pts);
  }
  // lettering at a sheet position; align -1: starts there, 0: centered, 1: ends there
  text(str, [x, y], size, { align = 0, upright = false, bold = false } = {}) {
    this.words.push({ str, x, y, size, align, upright, bold });
    const w = str.length * size * 0.5, lo = align < 0 ? 0 : align ? -w : -w / 2;
    if (upright) { this.cover([x - size / 2, y - w / 2]); this.cover([x + size / 2, y + w / 2]); } else { this.cover([x + lo, y - size / 2]); this.cover([x + lo + w, y + size / 2]); }
  }
  say(str, at, size = TXT.note, o) { [].concat(str).forEach((s, i) => { const [x, y] = this.p(at); this.text(s, [x, y - i * size * 1.25], size, o); }); }
  // a note with a line to what it names; `at`: where its text starts, sheet inches from the target
  note(str, target, [dx, dy], size = TXT.note) {
    const t = this.p(target), e = [t[0] + dx, t[1] + dy], k = dx < 0 ? -1 : 1, list = [].concat(str);
    this.raw('thin', t, e); this.raw('thin', e, [e[0] + 4 * k, e[1]]);
    for (const q of [[-0.9, -0.9], [-0.9, 0.9]]) this.raw('thin', [t[0] + q[0], t[1] + q[1]], [t[0] - q[0], t[1] - q[1]]);
    list.forEach((s, i) => this.text(s, [e[0] + 6 * k, e[1] - i * size * 1.25], size, { align: -k }));
  }
  // A string of dimensions: `at` are positions along it, `off` its place in sheet inches,
  // upright (beside the drawing) or level (under it). A figure too wide for its space steps
  // out from the line, clear of the others. `from`: where the extension lines start.
  dims(at, off, { upright = false, from = null, side = -1, names = {} } = {}) {
    const S = (v) => (upright ? this.oy : this.ox) + v * this.s, P = (along, out) => (upright ? [out, along] : [along, out]), T = 2.4, taken = [];
    for (const v of at) {
      this.raw('thin', P(S(v) - T, off - T), P(S(v) + T, off + T));
      if (from != null) this.raw('light', P(S(v), from), P(S(v), off - Math.sign(from - off) * 4));
    }
    for (let i = 1; i < at.length; i++) {
      const a = S(at[i - 1]), b = S(at[i]), str = names[i - 1] ? `${fig(at[i] - at[i - 1])} ${names[i - 1]}` : fig(at[i] - at[i - 1]), w = str.length * TXT.dim * 0.47, mid = (a + b) / 2;
      this.raw('thin', P(a, off), P(b, off));
      let k = 0;
      while ((k === 0 && w + 3 > b - a) || taken.some((q) => q.k === k && mid - w / 2 < q.b + 2 && mid + w / 2 > q.a - 2)) k++;
      taken.push({ k, a: mid - w / 2, b: mid + w / 2 });
      const out = k ? off + side * (5.5 + k * 7.5) : off + (upright ? -5 : 5);
      if (k) this.raw('light', P(mid, off), P(mid, out - side * 3));
      this.text(str, P(mid, out), TXT.dim, { upright });
    }
  }
  level(y, u, name, under = false) {
    const [x, v] = this.p([u, y]), r = 3;
    this.raw('thin', [x, v], [x + 92, v]);
    this.text(name, [x + 2, v + (under ? -4.4 : 4.4)], TXT.note, { align: -1 });
    for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8, b = ((k + 1) * Math.PI) / 8; this.raw('thin', [x + 92 + r + r * Math.cos(a), v + r * Math.sin(a)], [x + 92 + r + r * Math.cos(b), v + r * Math.sin(b)]); }
  }
  title(str, sub, [x, y]) {
    this.text(str, [x, y], TXT.title, { align: -1, bold: true });
    if (sub) this.text(sub, [x, y - 9.5], TXT.note, { align: -1 });
  }
  build(colors, z) {
    const g = new THREE.Group(), [ink, faint] = inks(colors), V = ([x, y]) => new THREE.Vector3(x, y, z);
    g.name = 'cross section';
    const add = (o, order) => { o.renderOrder = order; o.raycast = () => {}; g.add(o); };
    const lines = (pts, m, order) => pts.length && add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts.map(V)), m), order);
    const flat = (tris, color, order) => tris.length && add(new THREE.Mesh(new THREE.BufferGeometry().setFromPoints(tris.map(V)), new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, depthTest: false, side: THREE.DoubleSide })), order);
    lines(this.beyond, faint, 1000);
    flat(this.fills.flatMap((P) => THREE.ShapeUtils.triangulateShape(P.map((q) => new THREE.Vector2(...q)), []).flatMap((t) => t.map((i) => P[i]))), colors.paper, 1001);
    lines(this.light, faint, 1002);
    flat(this.heavy.flatMap(([a, b, w]) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [((b[0] - a[0]) / L) * (w / 2), ((b[1] - a[1]) / L) * (w / 2)], n = [-d[1], d[0]];
      const q = [[a[0] - d[0] + n[0], a[1] - d[1] + n[1]], [b[0] + d[0] + n[0], b[1] + d[1] + n[1]], [b[0] + d[0] - n[0], b[1] + d[1] - n[1]], [a[0] - d[0] - n[0], a[1] - d[1] - n[1]]];
      return [q[0], q[1], q[2], q[0], q[2], q[3]];
    }), colors.line, 1003);
    lines(this.thin, ink, 1004);
    for (const { str, x, y, size, align, upright, bold } of this.words) {
      const m = textMesh(str, size, colors, bold), w = m.userData.width;
      if (upright) m.geometry.rotateZ(Math.PI / 2);
      m.position.set(x - (align * w) / 2, y, z);
      m.renderOrder = 1005;
      g.add(m);
    }
    return { group: g, area: this.area };
  }
}

// the heights and thicknesses both sections share
function parts(cfg) {
  const U = cfg.upper, R = cfg.roof, F = U.floorFraming, L = cfg.insideFoam, g = gableGeometry(R), sec = Math.hypot(1, R.pitch);
  const deck = 1, raft = deck + R.rafterDepth * sec, drop = R.plate + R.pitch * 6.5 - U.floor - U.height; // plumb depths below the roof's surface: deck, rafters' underside, ceiling
  return { U, R, F, L, g, sec, deck, raft, drop, t: 7.625, slab: cfg.slabWork.top, slabT: cfg.slabWork.t, BT: cfg.blockTop, JB: F.top - F.depth, JT: F.top, F2: U.floor, CH: cfg.ceilingHeight, WT: U.floor + U.height,
    soffit: g.h(g.v0 - R.overhang) - R.fascia, G: cfg.grade, W: R.x1, D: R.z1, foot: -36 };
}

// The first floor's outside wall, cut: face at `o`, inward direction `k` (+1 or -1); openings
// [[bottom, top]] are cut out. Upwards from the footing to the joists.
function blockWall(p, P, o, k, gaps = []) {
  const u = (d) => o + k * d, { t, L, BT, JB, CH, slab, foot } = P, a = t + L.depth, b = a + L.strap, c = b + L.board;
  const spans = (y0, y1) => { let list = [[y0, y1]]; for (const [g0, g1] of gaps) list = list.flatMap(([q, r]) => (g1 <= q || g0 >= r ? [[q, r]] : [[q, g0], [g1, r]].filter(([m, n]) => n - m > 0.1))); return list; };
  for (const [y0, y1] of spans(foot, BT)) { p.cut(rect(u(0), y0, u(t), y1), 'block'); for (let y = BT - 8; y > y0 + 1; y -= 8) if (y < y1 - 1) p.line('thin', [u(0), y], [u(t), y]); }
  p.cut(rect(u(0), BT, u(7.25), JB), null);
  for (const y of [BT, JB - 1.5, JB - 3]) p.cut(rect(u(0), y, u(7.25), y + 1.5), 'wood', 0.5);
  p.batts([u(0.3), BT + 1.6], [u(0.3), JB - 3.1], [k * 6.6, 0]);
  for (const [y0, y1] of spans(slab, CH)) {
    p.cut(rect(u(t), y0, u(a), y1), 'foam', 0.4);
    p.cut(rect(u(a), y0, u(b), y1), null, 0.4);
    p.cut(rect(u(b), y0 === slab ? y0 + 0.5 : y0, u(c), y1), 'gypsum', 0.4);
  }
  // the footing under it: not seen yet, so dashed
  const f = [[u(-5), foot], [u(t + 5), foot], [u(t + 5), foot - 8], [u(-5), foot - 8]];
  f.forEach((q, i) => p.dashed('thin', q, f[(i + 1) % 4], 4, 2.5));
}
// a second-floor stud wall, cut: from y0 to `top` (a height, or one at each face), outside face `o`
function studWall(p, o, k, y0, top, { gap = null, batts = true, plates = true, inside = 0.5, ply = 0.5, stud = 5.5 } = {}) {
  const u = (d) => o + k * d, w = ply + stud + inside;
  for (const [a, b] of gap ? [[y0, gap[0]], [gap[1], top]] : [[y0, top]]) {
    p.cut(rect(u(0), a, u(w), b), null);
    if (ply) p.line('thin', [u(ply), a], [u(ply), b]);
    p.line('thin', [u(w - inside), a], [u(w - inside), b]);
    const lo = a === y0 ? a + 1.5 : a, hi = b === top && plates ? b - 3 : b, head = gap && a === gap[1];
    if (plates || a === y0) p.cut(rect(u(ply), a, u(ply + stud), a + 1.5), 'wood', 0.4);
    if (b === top && plates) for (const y of [b - 1.5, b - 3]) p.cut(rect(u(ply), y, u(ply + stud), y + 1.5), 'wood', 0.4);
    if (gap && b === gap[0]) p.cut(rect(u(ply), b - 1.5, u(ply + stud), b), 'wood', 0.4);
    if (head) p.cut(rect(u(ply), a + 1, u(ply + 4.5), a + 8.25), 'wood', 0.5);
    else if (batts) p.batts([u(ply + 0.2), lo + 0.2], [u(ply + 0.2), hi - 0.2], [k * (stud - 0.4), 0]);
  }
}
const windowCut = (p, o, k, w, y0, y1) => { const u = (d) => o + k * d; for (const y of [y0, y1 - 2]) p.cut(rect(u(1), y, u(4.5), y + 2), null, 0.5); for (const d of [2.3, 3]) p.line('thin', [u(d), y0 + 2], [u(d), y1 - 2]); p.line('beyond', [u(w), y0], [u(w), y1]); };
const windowBeyond = (p, a, y0, w, h, mid = 0) => { p.loop('beyond', rect(a, y0, a + w, y0 + h)); p.loop('beyond', rect(a + 2, y0 + 2, a + w - 2, y0 + h - 2)); for (let i = 1; i < mid; i++) p.line('beyond', [a + (w * i) / mid, y0 + 2], [a + (w * i) / mid, y0 + h - 2]); };
function earth(p, y, a, b) { p.line('thin', [a, y], [b, y]); for (let u = a + 4; u < b - 8; u += 26) for (let i = 0; i < 3; i++) p.line('light', [u + i * 3, y - 1], [u + i * 3 - 5, y - 6]); }
const pipe = (p, u, y, d) => { for (const r of [d / 2, d / 2 - 0.3]) { const pts = []; for (let i = 0; i <= 20; i++) pts.push([u + r * Math.cos((i * Math.PI) / 10), y + r * Math.sin((i * Math.PI) / 10)]); p.line('thin', ...pts); } };
// the slab and plank floor between a and b, with trenches [a, b, pipe at, pipe depth, size] cut through and patched
function slabCut(p, P, a, b, trenches, bottom) {
  p.cut(rect(a, P.slab - P.slabT, b, P.slab), 'concrete');
  for (const [q, r, at, y, d] of trenches) {
    p.cut(rect(q, P.slab - P.slabT, r, P.slab), 'gypsum');
    p.line('thin', [q, P.slab - P.slabT], [q, bottom], [r, bottom], [r, P.slab - P.slabT]);
    pipe(p, at, y, d);
  }
  p.cut(rect(a + 3.25, P.slab, b - 3.25, 0), null, 0.4);
}

// Details from above, 3 times the size of the sheet they go on: how each kind of wall is
// layered and spaced, every layer dimensioned. (Across the sheet: outside to inside; up it:
// along the wall.)  list: [[which wall, x, y of its title], …]; of: what the scale is against
// a ¼″ × 4″ flat-head masonry screw, its head flush with the strip's face at u = s
const SCREW = { long: 4, shell: 1.25 };
function masonryScrew(p, s, y) {
  const e = s - SCREW.long, r = 0.125;
  p.cut([[s, y + 0.25], [s - 0.2, y + r], [e + 0.2, y + r], [e, y], [e + 0.2, y - r], [s - 0.2, y - r], [s, y - 0.25]], null, 0.4);
  if (p.s > 3) for (let u = e + 0.3; u < e + 2; u += 0.22) p.line('thin', [u, y - 0.19], [u + 0.1, y + 0.19]);
}
// How the furring is fastened, from (x, y) down: one strip cut from top to bottom, then the
// wall seen from the room before the drywall goes on.
function furringDetail(p, t, x, y) {
  const Z = 4, H = 26, a = t + 2, s = a + 0.75, d = s + 0.5, rows = [5, 21], low = y - 20 - H * Z;
  p.view(1, 0, 0); p.title('FASTENING THE FURRING STRIPS', '4 TIMES THE SIZE OF THE SECTION, CUT DOWN THROUGH ONE STRIP', [x, y]);
  p.view(Z, x, low);
  // the block: its two face shells with the hollow cells between them, a joint every 8″
  for (const [q, r] of [[0, 0.8], [1.2, 8.8], [9.2, 16.8], [17.2, 24.8], [25.2, H]]) for (const [m, n] of [[0, SCREW.shell], [t - SCREW.shell, t]]) p.cut(rect(m, q, n, r), 'block', 0.6);
  p.cut(rect(t, 0, a, H), 'foam', 0.5); p.cut(rect(a, 0, s, H), 'grain', 0.6); p.cut(rect(s, 0, d, H), 'gypsum', 0.5);
  for (const v of rows) masonryScrew(p, s, v);
  p.cut([[d, 13.2], [d - 0.15, 13.07], [d - 1, 13], [d - 0.15, 12.93], [d, 12.8]], null, 0.4); // a drywall screw
  const column = [
    [['1×3 STRIP, STRAIGHT UP AND DOWN, OVER THE TAPED FOAM', '(R-13 FOAM)'], [a + 0.4, 24.4], 0],
    [['¼″ × 4″ FLAT-HEAD MASONRY SCREW, HEAD FLUSH:', '¾″ STRIP + 2″ FOAM + 1¼″ INTO THE BLOCK'], [a + 1, rows[1]], 18],
    [['3/16″ HOLE, DRILLED 1½″ INTO THE BLOCK', 'THROUGH STRIP AND FOAM, DUST CLEARED OUT'], [t - 0.7, rows[1] - 0.1], 36],
    [['1″ DRYWALL SCREW: STOPS IN THE STRIP, SHORT OF THE FOIL'], [d - 0.4, 13], 56],
    [['HOLLOW CELL. THE SCREW HOLDS IN THE BLOCK’S 1¼″ FACE:', 'SET IT AT MID-BLOCK, CLEAR OF THE JOINTS'], [t - SCREW.shell - 0.8, rows[0] + 1.6], 70],
    [['TRY A FEW SCREWS IN THE OLD BLOCK FIRST'], [s - 3.6, rows[0]], 92]];
  for (const [text, target, down] of column) { const [u, v] = p.p(target); p.note(text, target, [x + d * Z + 16 - u, low + H * Z - 6 - down - v]); }
  p.dims(rows, x - 9, { upright: true, from: x - 2 });
  p.dims([t - SCREW.shell, t, a, s, d], low - 9, { from: low - 2 });
  // the wall from the room
  const y2 = low - 62, W = 40, T = 56, base = y2 - 18 - T, at = [4, 20, 36], up = [4, 20, 36, 52];
  p.view(1, 0, 0); p.title('STRIPS AND SCREWS, FROM THE ROOM', 'SAME SCALE AS THE SECTION, BEFORE THE DRYWALL', [x, y2]);
  p.view(1, x, base);
  for (let v = 8; v < T; v += 8) p.dashed('light', [0, v], [W, v], 2, 2); // the block's joints, behind the foam
  p.line('thin', [0, 0], [W, 0]); p.line('thin', [0, 48.1], [W, 48.1]);
  for (const u of at) { p.cut(rect(u - 1.25, 0, u + 1.25, T), null, 0.5); for (const v of up) { p.line('thin', [u - 0.8, v - 0.8], [u + 0.8, v + 0.8]); p.line('thin', [u - 0.8, v + 0.8], [u + 0.8, v - 0.8]); } }
  p.note(['A SCREW EVERY 16″: EVERY SECOND BLOCK, AT ITS MIDDLE'], [at[2], up[3]], [16, 1]);
  p.note(['FOAM SEAM, TAPED'], [at[2] + 3, 48.1], [13, -8]);
  p.note(['BLOCK JOINTS BEHIND THE FOAM (DASHED)'], [at[2] + 3, 32], [13, -4]);
  p.note(['LOWEST SCREW ABOUT 4″ ABOVE THE SLAB'], [at[2], up[0]], [16, 8]);
  p.dims(up, x - 9, { upright: true, from: x - 2 }); p.dims(at, base - 9, { from: base - 2 });
}
// Under each material, what it adds: usual handbook figures (hollow block 1.1, drywall 0.45,
// ½″ plywood 0.6, vinyl siding 0.6, a ¾″ space facing foil 2.8). WHOLE: the wall with its air
// films, less what the strips and screws, or 2×6s over a quarter of it, let through.
const WHOLE = { first: 'WHOLE WALL: ABOUT R-17', second: 'WHOLE WALL: ABOUT R-17, COUNTING THE STUDS', inside: 'NOT INSULATED, HEATED BOTH SIDES' };
function wallDetails(p, t, list, of) {
  const L = 34, S = 3, sub = `3 TIMES THE SIZE OF THE ${of}`;
  for (const [kind, x, y] of list) {
    const start = (title, note) => { p.view(1, 0, 0); p.title(title, note, [x, y - 4]); p.text(WHOLE[kind], [x, y - 21], TXT.note, { align: -1, bold: true }); p.view(S, x + 4, y - 30 - L * S); };
    if (kind === 'first') {
      start('FIRST-FLOOR WALL, FROM ABOVE', sub);
      const a = t + 2, s = a + 0.75, d = s + 0.5;
      for (const [q, r] of [[0, 7.8], [8.2, 23.8], [24.2, L]]) { p.cut(rect(0, q, t, r), 'block'); for (const [m, n] of q === 0 ? [[-1, 6.5]] : r === L ? [[25.6, L + 1]] : [[9.6, 15.3], [16.7, 22.4]]) p.cut(rect(1.3, Math.max(0, m), t - 1.3, Math.min(L, n)), null, 0.4); }
      p.cut(rect(t, 0, a, L), 'foam', 0.5); p.cut(rect(a, 0, s, L), null, 0.4); p.cut(rect(s, 0, d, L), 'gypsum', 0.5);
      for (const y of [8, 24]) p.cut(rect(a, y - 1.25, s, y + 1.25), 'wood', 0.6);
      for (const y of [8, 24]) masonryScrew(p, s, y);
      p.note(['EXISTING BLOCK, 7⅝″, BARE OUTSIDE', '(R-1)'], [t - 1, 31], [44, 6]);
      p.note(['2″ FOIL-FACED FOAM, SEAMS TAPED', '(R-13)'], [t + 1, 28], [38, -1]);
      p.note(['1×3 FURRING STRIPS AT 16″,', '¼″ × 4″ SCREWS THROUGH THE FOAM INTO THE BLOCK'], [a + 0.4, 23.4], [33, -4]);
      p.note(['½″ DRYWALL, PAINTED', '(R-0.5)'], [s + 0.3, 17.5], [32, -4]);
      p.note(['¾″ SPACE BETWEEN THE STRIPS, FOR WIRES', '(R-2.8, FACING THE FOIL)'], [a + 0.4, 13.5], [33, -9]);
      p.dims([0, t, a, s, d], p.oy - 9, { from: p.oy - 2 });
      p.dims([0, t, d], p.oy - 50, {}); p.dims([0, d], p.oy - 78, {});
      p.dims([8, 24], p.ox - 9, { upright: true, from: p.ox - 2 });
    } else if (kind === 'second') {
      start('SECOND-FLOOR WALL, FROM ABOVE', sub);
      p.cut(rect(-0.75, 0, 0, L), null, 0.4); for (let y = 4; y < L; y += 12) p.cut(rect(-1.25, y, -0.75, y + 1.5), null, 0.4);
      p.cut(rect(0, 0, 0.5, L), 'grain', 0.5); p.cut(rect(0.5, 0, 6, L), null, 0.5); p.cut(rect(6, 0, 6.5, L), 'gypsum', 0.5);
      for (const y of [8, 24]) p.cut(rect(0.5, y - 0.75, 6, y + 0.75), 'wood', 0.6);
      for (const [q, r] of [[0, 7.2], [8.8, 23.2], [24.8, L]]) p.batts([0.7, q], [0.7, r], [5.1, 0]);
      p.note(['BOARD AND BATTEN VINYL SIDING, HOUSE WRAP', '(R-0.6)'], [-0.4, 31], [40, 6]);
      p.note(['½″ PLYWOOD', '(R-0.6)'], [0.25, 28], [38, 0]);
      p.note(['2×6 STUDS AT 16″'], [4.5, 24], [26, -6]);
      p.note(['BATTS, 5½″', '(R-21)'], [4.5, 17.5], [26, 0]);
      p.note(['½″ DRYWALL, PAINTED', '(R-0.5)'], [6.25, 12], [20, -4]);
      p.dims([0, 0.5, 6, 6.5], p.oy - 9, { from: p.oy - 2 }); p.dims([0, 6.5], p.oy - 40, {});
      p.dims([8, 24], p.ox - 12, { upright: true, from: p.ox - 5 });
    } else {
      start('INSIDE WALL, FROM ABOVE', sub);
      p.cut(rect(0, 0, 0.5, L), 'gypsum', 0.5); p.cut(rect(0.5, 0, 4, L), null, 0.5); p.cut(rect(4, 0, 4.5, L), 'gypsum', 0.5);
      for (const y of [8, 24]) p.cut(rect(0.5, y - 0.75, 4, y + 0.75), 'wood', 0.6);
      p.note(['½″ DRYWALL, BOTH SIDES', '(R-0.5 EACH)'], [4.25, 28], [20, 3]);
      p.note(['2×4 STUDS AT 16″'], [3, 24], [22, 0]);
      p.dims([0, 0.5, 4, 4.5], p.oy - 9, { from: p.oy - 2 }); p.dims([0, 4.5], p.oy - 50, {});
      p.dims([8, 24], p.ox - 9, { upright: true, from: p.ox - 2 });
    }
  }
}
// The wall details for a plan sheet, lying flat at height y, one under the other from (x, z)
// (far enough apart for the propane tanks beside the house to show between them).
export function planDetails(cfg, kinds, colors, { x, y, z }) {
  const p = new Pen();
  wallDetails(p, 7.625, kinds.map((k, i) => [k, 0, -i * 372]), 'PLAN');
  const { group, area } = p.build(colors, 0), dx = x - area.x0, dz = z + area.y1;
  group.name = 'wall details';
  group.rotation.x = -Math.PI / 2;
  group.position.set(dx, y, dz);
  return { group, area: { x0: x, x1: area.x1 + dx, z0: z, z1: dz - area.y0 } };
}

// The vented ridge, cut across: the plywood and metal stop RIDGE.slot past the ridge beam on
// each side, so air from the gap over the batts gets past the beam, and a metal cap covers the
// opening, held up on perforated closures the air leaves through.
const RIDGE = { slot: 1.5, cap: 8, lift: 1.3, t: 0.4 };
function ridgeVent(p, g, weight) {
  const { cap, lift, t } = RIDGE, y = (d) => g.h(g.vm - d);
  p.cut([[g.vm - cap, y(cap) + lift], [g.vm, g.ridgeY + lift], [g.vm + cap, y(cap) + lift], [g.vm + cap, y(cap) + lift + t], [g.vm, g.ridgeY + lift + t], [g.vm - cap, y(cap) + lift + t]], null, weight);
  for (const k of [-1, 1]) { const z = [[g.vm + k * (cap - 1.6), y(cap - 1.6)], [g.vm + k * (cap - 0.6), y(cap - 0.6)], [g.vm + k * (cap - 0.6), y(cap - 0.6) + lift], [g.vm + k * (cap - 1.6), y(cap - 1.6) + lift]]; p.cut(z, null, weight * 0.6); if (p.s > 1) p.hatch(z, 90, 1); }
}
// ---------- Section A: west to east, looking north ----------
function sectionA(cfg) {
  const p = new Pen(), P = parts(cfg), z = cfg.sections.ew, { W, F2, CH, JB, JT, slab, G, WT, g, drop } = P, IN1 = P.t + 3.25, peak = g.ridgeY - drop;
  const beam = [g.ridgeY - 1.35 - P.R.ridgeBeam.depth, g.ridgeY - 1.35], K = P.R.rake;
  // beyond: the north walls' windows and door, the low side of the ceiling, the skylights
  for (const [walls, f] of [[cfg.walls, 0], [P.U.walls, F2]]) for (const w of walls) if (w.exterior && w.z0 === 0 && w.x1 - w.x0 > 20) for (const o of w.openings || []) if (!o.shape) windowBeyond(p, w.x0 + o.at, f + (o.bottom ?? 0), o.width, o.height, o.width > 40 && o.type === 'window' ? 2 : 0);
  p.line('beyond', [6.5, WT], [W - 6.5, WT]);
  for (const [x0, z0, x1, z1] of P.U.skylights) { const a = g.h(z0) - drop, b = g.h(z1) - drop; p.loop('beyond', rect(x0, a, x1, b)); p.loop('beyond', rect(x0 + 2, a + 2, x1 - 2, b - 2)); }
  p.line('beyond', [IN1, 4], [W - IN1, 4]);
  // the ground, slab and first floor
  earth(p, G, -90, 0); earth(p, G, W, W + 60);
  const at = (id) => cfg.slabWork.trenches.find((q) => q.id === id).box, b2 = at('Bath 2 trench');
  slabCut(p, P, P.t, W - P.t, [[b2[0], b2[2], (b2[0] + b2[2]) / 2, -11.8, 3.5]], cfg.slabWork.bottom);
  const sf = cfg.walls.find((w) => w.id === 'East wall').openings[0];
  blockWall(p, P, 0, 1);
  blockWall(p, P, W, -1, [[sf.bottom, sf.bottom + sf.height]]);
  windowCut(p, W, -1, IN1, sf.bottom, sf.bottom + sf.height);
  const inner = (walls, y0, y1) => { for (const w of walls) if (!w.exterior && w.x1 - w.x0 < 12 && w.z0 < z && w.z1 > z) studWall(p, w.x0, 1, y0, y1, { ply: 0.5, stud: w.x1 - w.x0 - 1, batts: false }); };
  inner(cfg.walls, 0, CH);
  // the second floor: joists end on, subfloor, floor and ceiling
  p.cut(rect(0, JB, W, JT), null);
  p.cut(rect(0, JB, 1.5, JT), 'wood', 0.5); p.cut(rect(W - 1.5, JB, W, JT), 'wood', 0.5);
  for (let x = P.F.x0 + 0.75; x < W - P.t + 0.1; x += P.F.spacing) { p.cut(rect(x - 0.75, JB, x + 0.75, JT), 'wood', 0.5); if (x < 145) p.batts([x + 1, JB + 0.3], [x + 11, JB + 0.3], [0, 10]); }
  p.cut(rect(0, JT, W, JT + 0.75), null, 0.5); p.cut(rect(0, JT + 0.75, W, F2), null, 0.3);
  p.cut(rect(IN1, CH, W - IN1, JB), 'gypsum', 0.4);
  // the second-floor walls, up to the ridge
  const top = beam[0], [pw] = P.U.walls.filter((w) => w.id === 'Patio wall');
  studWall(p, 0, 1, F2, top, { batts: false, plates: false });
  studWall(p, pw.x0, 1, F2, top, { plates: false });
  inner(P.U.walls, F2, peak);
  studWall(p, W, -1, F2, top, { plates: false });
  // the posts under the ridge beam, in the walls the cut runs through
  for (const [a, w] of [[0.5, 5.5], [pw.x0 + 0.5, 5.5], [W - 6, 5.5], ...P.U.walls.filter((q) => q.id.startsWith('Bath 2 |')).map((q) => [q.x0 + 0.5, 3.5])]) { const post = rect(a, F2 + 1.5, a + w, top); p.cut(post, null, 0.6); p.hatch(post, 90, 1.4); }
  // the roof along the ridge: beam, rafter ends and deck, ceiling
  p.cut(rect(-K, beam[1], W + K, g.ridgeY), null);
  const cap = [g.ridgeY + RIDGE.lift, g.ridgeY + RIDGE.lift + RIDGE.t];
  p.hatch(rect(-K, g.ridgeY, W + K, cap[0]), 90, 3); p.cut(rect(-K, cap[0], W + K, cap[1]), null, 0.5); // the ridge vent's perforated closure beyond, under its cap
  p.cut(rect(-K, beam[0], W + K, beam[1]), 'grain');
  for (const [a, b] of [[6.5, pw.x0], [pw.x1, W - 6.5]]) p.cut(rect(a, peak, b, peak + 1.5), 'gypsum', 0.4);
  for (const x of [-K, W + K - 0.75]) p.cut(rect(x, g.ridgeY - 10, x + 0.75, g.ridgeY + 0.6), null, 0.5);

  // names, notes
  const name = (s, x, y) => p.say(s, [x, y], TXT.room, { bold: true });
  name('BEDROOM 1', 81, 62); name('KITCHEN, DINING & LIVING', 365, 62); name('SCREENED PATIO', 78, F2 + 122); name('BATH 2', 186, F2 + 122); name('BEDROOM 2', 347, F2 + 122);
  p.note(['GLULAM RIDGE BEAM, 5⅛″ WIDE.', 'DEPTH AND POSTS BY ENGINEER'], [W - 60, beam[0] + 6], [-34, -34]);
  p.note(['VENTED RIDGE CAP, FULL LENGTH'], [W + 4, cap[1]], [26, 14]);
  p.note(['POSTS UNDER THE BEAM, IN THE WALLS'], [pw.x1 - 3, F2 + 150], [-26, 8]);
  p.note(['2×12 JOISTS AT 12″, ¾″ SUBFLOOR'], [260.6, JB + 6], [14, -28]);
  p.note(['R-38 BATTS UNDER THE PATIO'], [62, JB + 5], [12, -28]);
  p.note(['4″ SLAB (EXISTING)'], [300, slab - 2], [16, -22]);
  p.note(['TRENCH FOR BATH 2\'S DRAIN, PATCHED'], [b2[2] - 2, -16], [16, -20]);
  p.note(['16′ KITCHEN WINDOW.', 'STEEL LINTEL BY ENGINEER'], [W - 5, 91], [-26, 6]);
  // dimensions: heights, west and east, then across the bottom and the top
  p.dims([P.slab - P.slabT, 0, P.BT, JB, F2, WT, peak, g.ridgeY], -38, { upright: true, from: -4 });
  p.dims([G, F2, g.ridgeY], -38 - GAP * 1.7, { upright: true });
  p.dims([sf.bottom, sf.bottom + sf.height, F2], W + 14, { upright: true, from: W + 3, side: 1 });
  p.dims([0, CH], W + 14 + GAP * 1.2, { upright: true, side: 1 });
  p.dims([F2, peak], W + 14 + GAP * 1.2, { upright: true, side: 1 });
  p.dims([0, CH], 225, { upright: true }); p.dims([F2, peak], 425, { upright: true });
  p.dims([F2, F2 + 36, F2 + 90], 24, { upright: true });
  for (const [y, s] of [[G, 'GROUND'], [0, '1ST FLOOR'], [P.BT, 'TOP OF BLOCK'], [CH, 'CEILING'], [F2, '2ND FLOOR'], [WT, 'CEILING AT THE EAVES'], [peak, 'CEILING AT THE RIDGE'], [g.ridgeY, 'ROOF PEAK']]) p.level(y, W + 48, s, y === G);
  const br = cfg.walls.find((w) => w.id === 'Bedroom 1 east wall'), b = P.foot - 22, up = P.U.walls.find((w) => w.id.startsWith('Bath 2 |'));
  p.dims([0, P.t, IN1, br.x0, br.x1, W - IN1, W - P.t, W], b, { from: P.foot - 10 });
  p.dims([0, W], b - 30, { from: b - 24 });
  p.dims([0, 6.5, pw.x0, pw.x1, up.x0, up.x1, W - 6.5, W], g.ridgeY + 16, { side: 1, from: g.ridgeY + 3 });
  p.dims([-K, 0, W, W + K], g.ridgeY + 46);
  p.title('SECTION A: WEST TO EAST, LOOKING NORTH', `CUT ALONG THE RIDGE, ${fmtFt(z)} FROM THE OUTSIDE OF THE NORTH WALL`, [0, b - 48]);

  furringDetail(p, P.t, W + 190, g.ridgeY + 10);
  wallDetails(p, P.t, [['first', -60, b - 68], ['second', 200, b - 68], ['inside', 400, b - 68]], 'SECTION');
  return p;
}

// ---------- Section B: north to south, looking east ----------
function sectionB(cfg) {
  const p = new Pen(), P = parts(cfg), X = cfg.sections.ns, { D, W, F2, CH, JB, JT, slab, G, WT, g, drop, deck, raft, R } = P, IN1 = P.t + 3.25, h = g.h, peak = g.ridgeY - drop;
  const st = cfg.stairs[0], porch = cfg.fixtures.find((f) => f.id === 'Front porch'), canopy = cfg.fixtures.find((f) => f.id === 'Awning (north)'), hole = P.U.floorHoles[0], gd = P.U.guards[0];
  const sky = P.U.skylights.find((s) => s[0] < X && s[2] > X), hall = P.U.walls.find((w) => w.id.startsWith('Rooms south wall')), north = P.U.walls.find((w) => w.id.startsWith('North wall')), win = north.openings.find((o) => north.x0 + o.at < X && north.x0 + o.at + o.width > X);
  const pz = porch.z + porch.depth, O = R.overhang, po = pz - (porch.postInset ?? 2), pf = cfg.stoneSteps.find((q) => q.id === 'Front porch floor').box[3]; // the porch's roof, its posts' outside face, its floor's edge
  // beyond: the east walls' windows, the laundry's door, the rest of the stair, the north canopy
  for (const [walls, f] of [[cfg.walls, 0], [P.U.walls, F2]]) for (const w of walls) if (w.exterior && w.x1 === W && w.z1 - w.z0 > 20) for (const o of w.openings || []) windowBeyond(p, w.z0 + o.at, f + o.bottom, o.width, o.height, o.width > 100 ? 4 : 2);
  const lw = P.U.walls.find((w) => w.id === 'Laundry west wall'), ld = lw.openings[0];
  windowBeyond(p, lw.z0 + ld.at, F2, ld.width, ld.height);
  const rise = st.rise / st.risers, step = (st.top - st.bottom) / (st.risers - 1), n = Math.min(st.risers - 1, Math.floor((X - st.bottom) / step) + 1), ty = n * rise;
  for (let i = n + 1; i <= st.risers; i++) p.line('beyond', [st.z0, i * rise], [st.z1, i * rise]);
  for (const v of [st.z0, st.z0 + 2, st.z1 - 2, st.z1]) p.line('beyond', [v, ty], [v, F2]);
  p.line('beyond', [IN1, 4], [D - IN1, 4]);
  p.loop('beyond', [[0, canopy.bottom], [-canopy.depth, canopy.bottom], [-canopy.depth, canopy.bottom + canopy.thickness], [0, canopy.bottom + canopy.thickness + canopy.slope * canopy.depth]]);
  p.loop('beyond', rect(po - porch.postSize, porch.postBase, po, porch.bottom));
  // the ground, porch floor and slab
  earth(p, G, -90, 0); earth(p, G, pf, pz + 60);
  p.cut(rect(D, porch.postBase - 2.4, pf, porch.postBase), 'gypsum', 0.5);
  earth(p, porch.postBase - 6.5, D, pf);
  const m = cfg.slabWork.trenches.find((q) => q.id === 'Main trench').box;
  slabCut(p, P, P.t, D - P.t, [[m[1], m[3], (m[1] + m[3]) / 2, -14.3, 3.5]], cfg.slabWork.bottom);
  blockWall(p, P, 0, 1); blockWall(p, P, D, -1);
  // the stair: the tread the cut goes through, on its two stringers, with its rail
  p.cut(rect(st.z0, ty - 1.5, st.z1, ty), 'grain', 0.6);
  for (const v of [st.z0 + 1, st.z1 - 3]) p.cut(rect(v, ty - 11, v + 2, ty - 1.5), null, 0.6);
  p.line('thin', [st.z0 + 1.5, ty], [st.z0 + 1.5, ty + 35]); p.cut(rect(st.z0 + 0.3, ty + 34.5, st.z0 + 2.7, ty + 36.5), null, 0.6);
  // the second floor: a joist seen from the side, the stairwell's headers, subfloor, ceiling
  p.cut(rect(1.5, JB, hole.z0 - 4.5, JT), 'none', 0.6);
  p.cut(rect(0, JB, 1.5, JT), 'wood', 0.5); p.cut(rect(D - 1.5, JB, D, JT), 'wood', 0.5);
  for (const a of [hole.z0 - 4.5, hole.z1]) for (let i = 0; i < 3; i++) p.cut(rect(a + i * 1.5, JB, a + (i + 1) * 1.5, JT), 'wood', 0.4);
  p.cut(rect(0, JT, hole.z0, JT + 0.75), null, 0.5); p.cut(rect(0, JT + 0.75, hole.z0, F2), null, 0.3);
  p.cut(rect(hole.z1, JT, D, F2), null, 0.5);
  p.cut(rect(IN1, CH, hole.z0, JB), 'gypsum', 0.4);
  // the second-floor walls, hall wall and stairwell guard
  studWall(p, 0, 1, F2, WT, { gap: [F2 + win.bottom, F2 + win.bottom + win.height] });
  windowCut(p, 0, 1, 6.5, F2 + win.bottom, F2 + win.bottom + win.height);
  studWall(p, D, -1, F2, WT);
  const hc = (v) => h(v) - drop;
  p.cut([[hall.z0, F2], [hall.z1, F2], [hall.z1, hc(hall.z1)], [hall.z0, hc(hall.z0)]], null);
  for (const v of [hall.z0 + 0.5, hall.z1 - 0.5]) p.line('thin', [v, F2], [v, hc(v)]);
  p.cut(rect(hall.z0 + 0.5, F2, hall.z1 - 0.5, F2 + 1.5), 'wood', 0.4);
  const gz = gd.from[1];
  p.line('thin', [gz, F2 + 4], [gz, F2 + gd.height - 2]);
  for (const y of [F2 + 2.5, F2 + gd.height - 2]) p.cut(rect(gz - 1.2, y, gz + 1.2, y + 2), null, 0.6);
  // siding, down over the short wall to the top of the block
  p.cut(rect(-0.75, P.BT - 0.5, 0, F2 + win.bottom), null, 0.3); p.cut(rect(-0.75, F2 + win.bottom + win.height, 0, P.soffit), null, 0.3);
  p.cut(rect(D, porch.bottom + porch.thickness + porch.slope * porch.depth, D + 0.75, P.soffit), null, 0.3);
  // the roof: each slope from its eave to the ridge beam
  const half = R.ridgeBeam.width / 2, vk = (P.soffit + 0.5 + raft - R.plate) / R.pitch, y1 = P.soffit + 0.5;
  for (const south of [false, true]) {
    const v = (q) => (south ? D - q : q), band = (a, b, q, r) => [[v(a), h(v(a)) - q], [v(b), h(v(b)) - q], [v(b), h(v(b)) - r], [v(a), h(v(a)) - r]];
    const holes = !south && sky ? [sky[1], sky[3]] : null, runs = holes ? [[-O, holes[0]], [holes[1], g.vm - half]] : [[-O, g.vm - half]];
    for (const [a, b] of runs) {
      if (a === -O) p.cut([[v(a + 0.75), h(v(a + 0.75)) - deck], [v(b), h(v(b)) - deck], [v(b), h(v(b)) - raft], [v(vk), y1], [v(a + 0.75), y1]], null, 0.7);
      else p.cut(band(a, b, deck, raft), null, 0.7);
      p.cut(band(a, b === g.vm - half ? b - RIDGE.slot : b, 0, deck), null, 0.6); // (open beside the ridge beam)
      const c = Math.max(a, 6.5) + (a > 0 ? 3 : 0), e = b - (holes && b === holes[0] ? 3 : 0), vent = deck + 1.75 * P.sec;
      p.line('thin', [v(c), h(v(c)) - vent], [v(e), h(v(e)) - vent]);
      p.batts([v(c), h(v(c)) - vent - 0.2], [v(e), h(v(e)) - vent - 0.2], [0, -(raft - vent - 0.5)]);
      p.cut(band(Math.max(a, 6.5), b === g.vm - half ? g.vm : b, raft, drop), 'gypsum', 0.4);
    }
    if (holes) {
      p.cut(band(holes[0] - 3, holes[0], deck, raft), 'wood', 0.5); p.cut(band(holes[1], holes[1] + 3, deck, raft), 'wood', 0.5);
      for (const [a, b] of [[holes[0] - 1.5, holes[0]], [holes[1], holes[1] + 1.5]]) p.cut(band(a, b, -6 * P.sec, 0), 'wood', 0.5);
      p.cut(band(holes[0] - 2.5, holes[1] + 2.5, -7.4 * P.sec, -6 * P.sec), null, 0.6);
      p.line('beyond', [holes[0], hc(holes[0])], [holes[0], h(holes[0])]); p.line('beyond', [holes[1], hc(holes[1])], [holes[1], h(holes[1])]);
    }
    // the double plate the rafters are notched over, soffit, fascia and gutter
    for (const y of [WT - 3, WT - 1.5]) p.cut(rect(v(0.5), y, v(6), y + 1.5), 'wood', 0.5);
    p.cut(rect(v(-O + 0.75), P.soffit - 0.5, v(0), P.soffit), null, 0.4);
    p.cut(rect(v(-O), P.soffit - 0.5, v(-O + 0.75), h(v(-O)) - 0.4), null, 0.5);
    const q = R.gutters.runs[south ? 1 : 0].top - 0.5; p.line('thin', [v(-O - 0.4), q], [v(-O - 0.4), q - 5], [v(-O - 4), q - 5], [v(-O - 6.2), q - 2], [v(-O - 6.2), q], [v(-O - 0.4), q]);
  }
  const bt = g.ridgeY - 1.35;
  p.cut(rect(g.vm - half, bt - R.ridgeBeam.depth, g.vm + half, bt), 'wood', 0.9);
  ridgeVent(p, g, 0.6);
  // the porch roof
  const pb = porch.bottom, pt = pb + porch.thickness, ph = pt + porch.slope * porch.depth;
  p.cut([[D, pb], [pz, pb], [pz, pt], [D, ph]], null, 0.8); p.line('thin', [D + 2, pb + 1], [pz - 2, pb + 1]); p.line('thin', [D + 2, ph - 1.8], [pz - 2, pt - 1.3]);
  p.cut(rect(D, pb, D + 2, ph), 'wood', 0.5); p.cut(rect(pz - 2, pb, pz, pt), 'wood', 0.5); p.cut(rect(po - porch.postSize / 2 - 2.6, pb + 1, po - porch.postSize / 2 + 2.6, pt + 3), 'wood', 0.5);

  // names, notes
  const name = (s, x, y) => p.say(s, [x, y], TXT.room, { bold: true });
  name('KITCHEN, DINING & LIVING', 105, 62); name('BEDROOM 2', 92, F2 + 103); name('HALL', 172, F2 + 58); name('PORCH', D + 32, 50); name('STAIR', 215, 34);
  p.note(['2×12 RAFTERS AT 16″, R-30 BATTS (9½″),', '1¾″ VENT GAP ABOVE THEM'], [200, h(200) - 8], [44, 40]);
  p.note(['BLACK STANDING-SEAM METAL', 'ON ⅝″ PLYWOOD'], [150, h(150)], [34, 26]);
  p.note(['GLULAM RIDGE BEAM,', 'SIZE BY ENGINEER'], [g.vm - 1, bt - 9], [-12, -35]);
  p.note(['VENTED RIDGE CAP'], [g.vm - 1, g.ridgeY + 1.5], [-8, 12]);
  p.note(['SKYLIGHT, 6″ CURB'], [sky[1] + 26, h(sky[1] + 26) + 8], [-24, 30]);
  p.note(['2×12 JOISTS AT 12″, ¾″ SUBFLOOR'], [60, JB + 5], [12, -26]);
  p.note(['4″ SLAB (EXISTING)'], [100, slab - 2], [14, -22]);
  p.note(['NEW DRAIN, SLAB PATCHED'], [m[1] + 4, -18], [-14, -14]);
  p.note(['EXISTING FOOTING: SIZE AND DEPTH NOT KNOWN.', 'DIG TO CHECK'], [D + 3, P.foot - 4], [22, 4]);
  // the slope of each roof: the two of the house, the porch's and the north awning's
  const mark = (v, y, up, pitch, r = 24) => { const k = r * pitch, a = v - (up * r) / 2, b = v + (up * r) / 2; p.line('thin', [a, y], [b, y + k], [a, y + k], [a, y]); p.say('12', [v, y + k + 4.6], TXT.dim); p.say(String(+(pitch * 12).toFixed(1)), [a - up * 5, y + k / 2], TXT.dim); };
  for (const v of [8, D - 4]) mark(v, h(v) + 16, v < g.vm ? 1 : -1, R.pitch);
  mark(D + porch.depth * 0.56, pt + porch.slope * porch.depth * 0.44 + 8, -1, porch.slope);
  mark(-canopy.depth / 2, canopy.bottom + canopy.thickness + (canopy.slope * canopy.depth) / 2 + 5, 1, canopy.slope);
  // dimensions
  p.dims([slab - P.slabT, 0, P.BT, JB, F2, WT, peak, g.ridgeY], -62, { upright: true, from: -4 });
  p.dims([G, F2, P.soffit], -62 - GAP * 1.7, { upright: true });
  p.dims([G, g.ridgeY], -62 - GAP * 2.8, { upright: true });
  const s0 = F2 + win.bottom, s1 = s0 + win.height;
  p.dims([F2, s0, s1], 26, { upright: true }); p.dims([0, CH], 40, { upright: true }); p.dims([F2, peak], g.vm + 22, { upright: true });
  p.dims([F2, F2 + gd.height], gz - 9, { upright: true });
  p.dims([0, ty], 200, { upright: true });
  const e = pz + 14; p.dims([porch.postBase, pb, ph], e, { upright: true, from: pz + 3, side: 1 });
  for (const [y, s] of [[G, 'GROUND'], [0, '1ST FLOOR'], [P.BT, 'TOP OF BLOCK'], [CH, 'CEILING'], [F2, '2ND FLOOR'], [P.soffit, 'SOFFIT'], [WT, 'CEILING AT THE EAVES'], [peak, 'CEILING AT THE RIDGE'], [g.ridgeY, 'ROOF PEAK']]) p.level(y, e + 20, s, y === G);
  p.dims([0, 6.5, hall.z0, hall.z1, gz, D - 6.5, D], F2 + 74, {});
  const b = P.foot - 22;
  p.dims([0, P.t, IN1, D - IN1, D - P.t, D, po, pz], b, { from: P.foot - 10 });
  p.dims([0, D, pz], b - 30, { from: b - 24 });
  p.dims([-O, 0, D, D + O], g.ridgeY + 26, {});
  p.title('SECTION B: NORTH TO SOUTH, LOOKING EAST', `CUT THROUGH THE STAIR, ${fmtFt(X)} FROM THE OUTSIDE OF THE WEST WALL`, [-60, b - 48]);

  // details, cut upright: the wall at the slab, at the second floor and at the eave
  const S = 3, top = b - 68, t = P.t, a = t + 2, s = a + 0.75, d = s + 0.5;
  const start = (x, title, u0, yTop) => { p.view(1, 0, 0); p.title(title, '3 TIMES THE SIZE OF THE SECTION', [x, top - 4]); p.view(S, x - u0 * S, top - 24 - yTop * S); };
  start(-150, 'WALL AT THE SLAB', -9, 24);
  p.cut(rect(0, -18, t, 24), 'block'); for (const y of [-16, -8, 0, 8, 16]) p.line('thin', [0, y], [t, y]);
  p.line('thin', [-9, G], [0, G]); p.hatch(rect(-9, G - 5, 0, G), 60, 4);
  p.cut(rect(t, slab - 4, 27, slab), 'concrete'); p.hatch(rect(t, slab - 9, 27, slab - 4), 60, 9);
  p.cut(rect(d, slab, 27, 0), 'grain', 0.5);
  p.cut(rect(t, slab, a, 24), 'foam', 0.5); p.cut(rect(a, slab, s, 24), 'grain', 0.5); p.cut(rect(s, slab + 0.5, d, 24), 'gypsum', 0.5); p.cut(rect(d, 0, d + 0.6, 4), null, 0.5);
  p.note(['EXISTING BLOCK, 7⅝″', '(R-1)'], [t - 1, 21], [62, 6]); p.note(['2″ FOAM, SEALED TO THE SLAB', '(R-13)'], [t + 1, 18.5], [56, -1]); p.note(['1×3 FURRING STRIP, ¾″'], [a + 0.4, 16], [52, -8]); p.note(['½″ DRYWALL, ½″ OFF THE SLAB', '(R-0.5)'], [s + 0.3, 13.5], [51, -10]);
  p.note(['PLANK FLOOR'], [20, -0.5], [20, 8]); p.note(['4″ SLAB'], [20, -3.5], [28, -14]);
  p.dims([0, t, a, s, d], p.oy - 18 * S - 8, { from: p.oy - 18 * S - 2 }); p.dims([0, d], p.oy - 18 * S - 46, {});
  p.dims([slab - 4, slab, 0], p.ox - 32, { upright: true, from: p.ox - 28 }); p.dims([G, 0], p.ox - 58, { upright: true });

  start(90, 'TOP OF THE BLOCK AND SECOND FLOOR', -9, 134);
  p.cut(rect(0, 86, t, P.BT), 'block'); p.line('thin', [0, 88], [t, 88]);
  p.cut(rect(t, 86, a, CH), 'foam', 0.5); p.cut(rect(a, 86, s, CH), 'grain', 0.5); p.cut(rect(s, 86, d, CH), 'gypsum', 0.5);
  p.cut(rect(0, P.BT, 7.25, JB), null, 0.6); for (const y of [P.BT, JB - 3, JB - 1.5]) p.cut(rect(0, y, 7.25, y + 1.5), 'wood', 0.6); p.batts([0.3, P.BT + 1.7], [0.3, JB - 3.2], [6.6, 0]);
  p.cut(rect(1.5, JB, 27, JT), 'grain', 0.6); p.cut(rect(0, JB, 1.5, JT), 'wood', 0.6); p.cut(rect(0, JT, 27, JT + 0.75), null, 0.6); p.cut(rect(6.5, JT + 0.75, 27, F2), 'grain', 0.5); p.cut(rect(d, CH, 27, JB), 'gypsum', 0.5);
  p.cut(rect(0, JT + 0.75, 0.5, 134), 'grain', 0.5); p.cut(rect(0.5, JT + 0.75, 6, 134), null, 0.5); p.cut(rect(0.5, JT + 0.75, 6, JT + 2.25), 'wood', 0.5); p.batts([0.7, JT + 2.5], [0.7, 133.8], [5.1, 0]); p.cut(rect(6, F2, 6.5, 134), 'gypsum', 0.5);
  p.cut(rect(-0.75, P.BT - 0.5, 0, 134), null, 0.5);
  p.note(['2×6 WALL WITH BATTS, 6½″', '(R-21 BATTS)'], [5, 130], [72, 2]); p.note(['¾″ SUBFLOOR, WOOD FLOOR'], [16, JT + 0.6], [42, 12]); p.note(['2×12 JOIST ON THE SHORT WALL'], [16, JB + 6], [42, 0]); p.note(['½″ DRYWALL CEILING'], [20, CH + 0.4], [30, -8]);
  p.note(['12¾″ WALL OF 2×8s ON A TREATED SILL,', 'BOLTED TO THE BLOCK', '(R-21 BATTS + R-13 FOAM)'], [6.5, P.BT + 5], [68, -2]); p.note(['BLOCK, FOAM, STRIPS AND DRYWALL', '(R-13 FOAM)'], [t + 1, 90], [66, -2]);
  p.dims([P.BT, JB, JT, F2], p.ox - 14, { upright: true, from: p.ox - 5 }); p.dims([P.BT, F2], p.ox - 44, { upright: true });
  p.dims([0, t, d], p.oy + 86 * S - 8, { from: p.oy + 86 * S - 2 });

  start(345, 'EAVE', -33, 250);
  const v1 = 18, bd = (q, r, u0 = 0) => [[u0, h(u0) - q], [v1, h(v1) - q], [v1, h(v1) - r], [u0, h(u0) - r]];
  p.cut(rect(0, 206, 0.5, WT - 3), 'grain', 0.5); p.cut(rect(0.5, 206, 6, WT - 3), null, 0.5); p.batts([0.7, 206.2], [0.7, WT - 3.2], [5.1, 0]); p.cut(rect(6, 206, 6.5, WT), 'gypsum', 0.5); p.cut(rect(-0.75, 206, 0, P.soffit - 0.5), null, 0.5);
  p.cut([[-O + 0.75, h(-O + 0.75) - deck], [v1, h(v1) - deck], [v1, h(v1) - raft], [vk, y1], [-O + 0.75, y1]], null, 0.7);
  const vent = deck + 1.75 * P.sec; p.line('thin', [1, h(1) - vent], [v1, h(v1) - vent]); p.batts([6.5, h(6.5) - vent - 0.2], [v1, h(v1) - vent - 0.2], [0, -(raft - vent - 0.5)]);
  p.cut([[-O, h(-O)], [v1, h(v1)], [v1, h(v1) - deck], [-O, h(-O) - deck]], null, 0.6); p.cut(bd(raft, drop, 6.5), 'gypsum', 0.5);
  for (const y of [WT - 3, WT - 1.5]) p.cut(rect(0.5, y, 6, y + 1.5), 'wood', 0.6);
  p.cut(rect(-O + 0.75, P.soffit - 0.5, 0, P.soffit), 'grain', 0.5); p.cut(rect(-O, P.soffit - 0.5, -O + 0.75, h(-O) - 0.6), null, 0.5);
  const gq = R.gutters.runs[0].top - 0.5; p.line('thin', [-O - 0.4, gq], [-O - 0.4, gq - 5], [-O - 4, gq - 5], [-O - 6.2, gq - 2], [-O - 6.2, gq], [-O - 0.4, gq]);
  p.note(['STANDING-SEAM METAL ON ⅝″ PLYWOOD'], [14, h(14) - 0.5], [26, 4]); p.note(['1¾″ VENT GAP, OPEN TO THE SOFFIT'], [14, h(14) - deck - 1], [26, -4]); p.note(['BATTS, 9½″, BETWEEN 2×12s', '(R-30)'], [14, h(14) - 9], [26, -6]); p.note(['½″ DRYWALL ON STRIPS'], [14, h(14) - drop + 0.8], [26, -8]);
  p.note(['DOUBLE 2×6 PLATE, RAFTERS NOTCHED OVER IT'], [5, WT - 2], [53, -20]); p.note(['VENTED CEDAR SOFFIT, RAFTER TAILS CUT LEVEL'], [-3, P.soffit - 0.3], [77, -14]);
  p.dims([-O, 0], p.oy + 206 * S - 4, {}); p.dims([0, 6.5], p.oy + 206 * S - 8, { from: p.oy + 206 * S - 2 });

  // the ridge vent, beside the roof
  const rx = pz + 172, ry = g.ridgeY + 10, w = 14, low = g.ridgeY - 24, Z = 4;
  p.view(1, 0, 0); p.title('RIDGE VENT', '4 TIMES THE SIZE OF THE SECTION', [rx, ry]); p.view(Z, rx - (g.vm - w) * Z, ry - 22 - (g.ridgeY + 2) * Z);
  for (const k of [-1, 1]) {
    const v = (q) => g.vm + k * q, y = (q) => h(g.vm - q), strip = (q0, q1, a0, b0) => [[v(q0), y(q0) - a0], [v(q1), y(q1) - a0], [v(q1), y(q1) - b0], [v(q0), y(q0) - b0]];
    p.cut(strip(half, w, deck, raft), null, 0.7);
    p.line('thin', [v(half), y(half) - vent], [v(w), y(w) - vent]);
    p.batts([v(half + 0.3), y(half + 0.3) - vent - 0.2], [v(w), y(w) - vent - 0.2], [0, -(raft - vent - 0.5)]);
    p.cut(strip(half + RIDGE.slot, w, 0, deck), null, 0.6);
    p.cut(strip(0, w, raft, drop), 'gypsum', 0.5);
    // the way the air goes: up the gap, through the slot and out under the cap
    const mid = (deck + vent) / 2, q = half + RIDGE.slot / 2, out = [v(RIDGE.cap + 3), y(RIDGE.cap + 3) + 0.65], path = [[v(w - 1), y(w - 1) - mid], [v(q + 0.4), y(q + 0.4) - mid], [v(q), y(q) + 0.65], out];
    p.line('thin', ...path); p.line('thin', [out[0] - k * 1.1, out[1] + 1.1], out, [out[0] - k * 1.3, out[1] - 0.1]);
  }
  p.cut(rect(g.vm - half, bt - R.ridgeBeam.depth, g.vm + half, bt), 'wood', 0.9);
  ridgeVent(p, g, 0.7);
  const at = (q, d) => [g.vm + q, h(g.vm - q) - d];
  // (its notes in a column on the right)
  const column = [
    [['METAL RIDGE CAP'], at(4, -1.6), 0],
    [['PERFORATED CLOSURE, AIR OUT'], at(RIDGE.cap - 1, -0.6), 14],
    [['1½″ SLOT IN THE PLYWOOD AND', 'METAL, EACH SIDE OF THE BEAM'], at(half + 0.9, 0.3), 28],
    [['1¾″ VENT GAP, FROM THE SOFFIT'], at(12, (deck + vent) / 2), 48],
    [['BATTS, 9½″', '(R-30)'], at(12, 8), 64],
    [['½″ DRYWALL ON STRIPS'], at(12, drop - 0.8), 80],
    [['GLULAM RIDGE BEAM, SIZE BY ENGINEER'], [g.vm + 1, bt - R.ridgeBeam.depth + 1], 96]];
  for (const [text, target, down] of column) { const [x, y] = p.p(target); p.note(text, target, [rx + 2 * w * Z + 16 - x, ry - 20 - down - y]); }
  p.dims([g.vm - half - RIDGE.slot, g.vm - half, g.vm + half, g.vm + half + RIDGE.slot], p.oy + low * Z - 4, { from: p.oy + low * Z + 6 });
  furringDetail(p, P.t, rx, ry - 160);
  return p;
}

// the drawing on a plane at z, facing south: { group, area } in inches
export const drawSection = (cfg, which, colors, z) => (which === 'sectionB' ? sectionB : sectionA)(cfg).build(colors, z);
