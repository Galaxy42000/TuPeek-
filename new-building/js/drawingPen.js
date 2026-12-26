import * as THREE from 'three';
import { inks, textMesh } from './elevationDims.js';
import { fmtFt, fmtIn } from './units.js';

// The pen the blueprint's cross sections and construction details are drawn with
// (js/sectionDrawing.js, js/detailDrawings.js).

export { fmtFt };
export const TXT = { dim: 6, note: 5, room: 7, title: 9 }, GAP = 17;
export const fig = (v) => (v < 12 ? fmtIn(v).replace(/^0(?=[^″])/, '') : fmtFt(v));
export const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];

// Collects a drawing, then makes it into meshes. `view(s, ox, oy)` sets the scale and place of
// what is drawn next; lettering and dimension offsets are in sheet inches whatever the scale.
export class Pen {
  constructor() {
    Object.assign(this, { beyond: [], fills: [], light: [], thin: [], heavy: [], words: [], bubbles: [], spots: [], cells: [], snaps: [], tints: [], contour: [], water: [], s: 1, ox: 0, oy: 0 });
    this.area = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  }
  view(s, ox, oy) { Object.assign(this, { s, ox, oy }); }
  p([u, y]) { return [this.ox + u * this.s, this.oy + y * this.s]; }
  cover([x, y]) { const a = this.area; a.x0 = Math.min(a.x0, x); a.x1 = Math.max(a.x1, x); a.y0 = Math.min(a.y0, y); a.y1 = Math.max(a.y1, y); }
  raw(to, a, b) { this[to].push(a, b); this.cover(a); this.cover(b); }
  // (what is drawn, not lettered or hatched, is what the Measure tool can catch)
  snap(a, b) { this.snaps.push([...a, ...b]); }
  line(to, ...pts) { if (to !== 'light') for (let i = 1; i < pts.length; i++) this.snap(this.p(pts[i - 1]), this.p(pts[i])); for (let i = 1; i < pts.length; i++) this.raw(to, this.p(pts[i - 1]), this.p(pts[i])); }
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
    pts.forEach((q, i) => { const a = this.p(q), b = this.p(pts[(i + 1) % pts.length]); this.heavy.push([a, b, weight]); this.snap(a, b); });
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
  text(str, [x, y], size, { align = 0, upright = false, bold = false, turn = 0, color = null } = {}) {
    this.words.push({ str, x, y, size, align, upright, bold, turn, color });
    const w = str.length * size * (bold ? 0.66 : 0.6), lo = align < 0 ? 0 : align ? -w : -w / 2;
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
  // a bent sheet of metal, seen on edge
  metal(pts, w = 0.9) { pts.slice(1).forEach((q, i) => { const a = this.p(pts[i]), b = this.p(q); this.heavy.push([a, b, w]); this.snap(a, b); this.cover(a); this.cover(b); }); }
  // A detail's bubble at a sheet position: its letter over the sheet it is drawn on. `to`: the
  // sheet that a click on it opens.
  bubble([x, y], letter, sheet, to, r = 9.5) {
    this.bubbles.push({ x, y, r, letter, sheet }); this.spots.push({ letter, x, y, r, to });
    this.cover([x - r, y - r]); this.cover([x + r, y + r]);
  }
  // a dashed ring round the part a detail shows, joined to its bubble; `at`, `spot`: where the
  // ring and the bubble go, in the drawing's own inches; ring: its radius
  callout(at, ring, spot, letter, sheet, to) {
    const a = this.p(at), b = this.p(spot), n = Math.max(8, Math.round(ring / 1.1)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    for (let i = 0; i < n; i++) { const q = (i / n) * 2 * Math.PI, w = ((i + 0.62) / n) * 2 * Math.PI, m = (q + w) / 2, on = (k) => [a[0] + ring * Math.cos(k), a[1] + ring * Math.sin(k)]; for (const [e, f] of [[q, m], [m, w]]) this.heavy.push([on(e), on(f), 0.7]); }
    if (L > ring + 9.5) this.heavy.push([[a[0] + d[0] * ring, a[1] + d[1] * ring], [b[0] - d[0] * 9.5, b[1] - d[1] * 9.5], 0.7]);
    this.bubble(b, letter, sheet, to);
  }
  // notes in a column at sheet position (x, y) down, each with its line: [[lines, target], …]
  column(x, y, list, gap = 5.5) { for (const [text, target] of list) { const [u, v] = this.p(target); this.note(text, target, [x - 6 - u, y - v]); y -= [].concat(text).length * TXT.note * 1.25 + gap; } }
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
    // the site plan's own colors: tinted land and ponds, contours, and streams by their width
    const mix = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`, tone = this.water.length ? { land: mix(colors.paper, colors.line, 0.13), pond: mix(colors.paper, '#7fd4ff', 0.3), zone: mix(colors.paper, '#7ee08a', 0.42), contour: '#c9bd86', faint: mix(colors.paper, colors.line, 0.6) } : {};
    for (const { pts, color } of this.tints) flat(THREE.ShapeUtils.triangulateShape(pts.map((q) => new THREE.Vector2(...q)), []).flatMap((t) => t.map((i) => pts[i])), tone[color], color === 'land' ? 996 : 997);
    lines(this.contour, new THREE.LineBasicMaterial({ color: tone.contour, toneMapped: false, transparent: true, opacity: 0.75, depthTest: false }), 998);
    const strip = ([a, b, w]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [((b[0] - a[0]) / L) * (w / 2), ((b[1] - a[1]) / L) * (w / 2)], n = [-d[1], d[0]]; const q = [[a[0] - d[0] + n[0], a[1] - d[1] + n[1]], [b[0] + d[0] + n[0], b[1] + d[1] + n[1]], [b[0] + d[0] - n[0], b[1] + d[1] - n[1]], [a[0] - d[0] - n[0], a[1] - d[1] - n[1]]]; return [q[0], q[1], q[2], q[0], q[2], q[3]]; };
    flat(this.water.filter((q) => !q[3]).flatMap(strip), mix(colors.paper, '#7fd4ff', 0.6), 999);
    flat(this.water.filter((q) => q[3]).flatMap(strip), '#7fd4ff', 1000.5);
    lines(this.beyond, faint, 1000);
    flat(this.fills.flatMap((P) => THREE.ShapeUtils.triangulateShape(P.map((q) => new THREE.Vector2(...q)), []).flatMap((t) => t.map((i) => P[i]))), colors.paper, 1001);
    lines(this.light, faint, 1002);
    flat(this.heavy.flatMap(([a, b, w]) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [((b[0] - a[0]) / L) * (w / 2), ((b[1] - a[1]) / L) * (w / 2)], n = [-d[1], d[0]];
      const q = [[a[0] - d[0] + n[0], a[1] - d[1] + n[1]], [b[0] + d[0] + n[0], b[1] + d[1] + n[1]], [b[0] + d[0] - n[0], b[1] + d[1] - n[1]], [a[0] - d[0] - n[0], a[1] - d[1] - n[1]]];
      return [q[0], q[1], q[2], q[0], q[2], q[3]];
    }), colors.line, 1003);
    lines(this.thin, ink, 1004);
    for (const { str, x, y, size, align, upright, bold, turn, color } of this.words) {
      const m = textMesh(str, size, color ? { ...colors, line: tone[color] } : colors, bold), w = m.userData.width;
      if (turn) m.geometry.rotateZ(turn);
      if (upright) m.geometry.rotateZ(Math.PI / 2);
      m.position.set(x - (align * w) / 2, y, z);
      m.renderOrder = 1005;
      g.add(m);
    }
    // the bubbles, over everything
    for (const { x, y, r, letter, sheet } of this.bubbles) {
      const ring = Array.from({ length: 41 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 20), y + r * Math.sin((i * Math.PI) / 20)]);
      flat(ring.slice(1).flatMap((q, i) => [[x, y], ring[i], q]), colors.paper, 1006);
      flat([...ring.slice(1).map((q, i) => [ring[i], q]), [[x - r, y], [x + r, y]]].flatMap(([a, b]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / L) * 0.45, ((b[0] - a[0]) / L) * 0.45]; const q = [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]]; return [q[0], q[1], q[2], q[0], q[2], q[3]]; }), colors.line, 1007);
      for (const [str, dy, size] of [[letter, 4.1, 7], [sheet, -4, 4.8]]) { const m = textMesh(str, size, colors, true); m.position.set(x, y + dy, z); m.renderOrder = 1008; g.add(m); }
    }
    Object.assign(g.userData, { spots: this.spots, cells: this.cells, snaps: this.snaps }); // cells: where a detail is, and how many times enlarged
    return { group: g, area: this.area };
  }
}
