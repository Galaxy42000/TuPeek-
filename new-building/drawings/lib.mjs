// Shared by the drawing scripts (make.mjs: version 11, make9.mjs: versions 9 and 10): the
// drafting helpers, the framing sheet S1, and the PDF writer (needs Playwright).
import { createRequire } from 'node:module';
import { WALL, BENCH } from '../rooms/grading.js';


export const W = 480, D = 240.5, EXT = 7.625;
export const ft = (v) => { const s = Math.round(Math.abs(v) * 8) / 8, f = Math.floor(s / 12), i = s - 12 * f, w = Math.floor(i), fr = { 0: '', 1: '⅛', 2: '¼', 3: '⅜', 4: '½', 5: '⅝', 6: '¾', 7: '⅞' }[Math.round((i - w) * 8)]; return f ? `${f}′-${w}${fr}″` : `${w || !fr ? w : ''}${fr}″`; };
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const line = (x0, y0, x1, y1, c = 'm') => `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" class="${c}"/>`;
export const rect = (x, y, w, h, c = 'm') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${c}"/>`;
export const text = (x, y, s, c = 't', a = 'start', rot = 0) => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}>${esc(s)}</text>`;
export const para = (x, y, lines, c = 't', lh = 15) => lines.map((s, i) => text(x, y + i * lh, s, s.startsWith('#') ? 'h' : c).replace('>#', '>')).join('');
export const wrap = (s, n) => { const out = ['']; for (const w of s.split(' ')) { if ((out.at(-1) + ' ' + w).length > n) out.push(w); else out[out.length - 1] = (out.at(-1) + ' ' + w).trim(); } return out; };
export const notes = (x, y, items, n = 62) => { let s = '', k = y; for (const it of items) { if (it.startsWith('#')) { k += 6; s += text(x, k, it.slice(1), 'h'); k += 17; } else { wrap(it, n).forEach((l, i) => { s += text(x + (i ? 10 : 0), k, (i || /^\d\./.test(it) ? '' : '• ') + l); k += 14; }); k += 3; } } return s; };
export const dim = (x0, y0, x1, y1, s, off = -5) => { const v = Math.abs(x1 - x0) < 0.1, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, k = v ? [4, -4] : [4, 4];
  return line(x0, y0, x1, y1, 'd') + [[x0, y0], [x1, y1]].map(([x, y]) => line(x - 4, y + 4, x + 4, y - 4, 'd')).join('') + (v ? text(mx + off, my, s, 'dt', 'middle', -90) : text(mx, my + off, s, 'dt', 'middle')); };
export const leader = (x0, y0, x1, y1, s, c = 't', a = 'start') => line(x0, y0, x1, y1, 'd') + `<circle cx="${x0}" cy="${y0}" r="2" fill="#333"/>` + text(x1 + (a === 'start' ? 4 : -4), y1 + 4, s, c, a);
export const sheet = (no, title, scale, body, name = 'VERSION 11') => `<svg viewBox="0 0 1700 1100"><rect width="1700" height="1100" fill="#fff"/>${rect(25, 25, 1650, 1050, 'b')}${body}
${rect(1255, 990, 420, 85, 'b')}${text(1270, 1012, `3088 DELPS · ${name}`, 'h')}${text(1270, 1034, title, 'ti')}${text(1270, 1052, scale, 't')}${text(1270, 1067, 'PRELIMINARY: not for construction until engineered and approved', 'w')}${text(1655, 1040, no, 'no', 'end')}</svg>`;

// ---------- plan helpers: k = paper units (1/100″) per model inch ----------
export const plan = (ox, oy, k) => ({ k, X: (x) => ox + x * k, Z: (z) => oy + z * k, R: (x0, z0, x1, z1, c) => rect(ox + x0 * k, oy + z0 * k, (x1 - x0) * k, (z1 - z0) * k, c) });
export const shell = (P) => P.R(0, 0, W, D, 'wall') + P.R(EXT, EXT, W - EXT, D - EXT, 'in');
export const joistXs = (C) => { const a = [C.x0 + 0.75, ...C.joist.extra, C.x1 - 0.75]; for (let x = C.joist.first; x < C.x1 - 3; x += C.joist.spacing) a.push(x); return a; };
export const pipeClass = (r) => (r.id === 'H₂O' ? 'cold' : r.id.startsWith('Existing') ? 'old' : r.kind === 'vent' ? 'vent' : 'waste');
export const widthOf = (r) => ({ 1.5: 2.2, 2: 3, 3: 4.6, 4: 6 }[r.size] ?? 2);
export const pipePlan = (P, r, keep = () => true) => { const p = r.path.filter(keep); return p.length < 2 ? '' : `<polyline points="${p.map(([x, , z]) => `${P.X(x)},${P.Z(z)}`).join(' ')}" class="${pipeClass(r)}" stroke-width="${widthOf(r)}"/>`; };
export const co = (x, y) => `<circle cx="${x}" cy="${y}" r="7" class="co"/>${text(x, y + 3.5, 'CO', 'cot', 'middle')}`;

// ---------- S1: floor framing ----------
const k1 = 25 / 12;
// C: the crawl config; o: { raise, drain: [[z, y], [z, y]] (the pipe shown in the section),
// stairPost: [dx, dz] to its label, door: [x0, x1, size], porch: { depth, text },
// crawlNote, wallNote, name }
export function S1(C, o) {
  const RAISE = o.raise, G = -RAISE - 4;
  const P = plan(120, 130, k1), H = C.hatch, T = 1.5; let s = text(120, 62, 'RAISED FIRST FLOOR: FRAMING PLAN', 'big') + shell(P);
  for (const z of [C.z0, C.z1 - T]) s += P.R(C.x0, z, C.x1, z + T, 'led');
  const more = C.openings || [];
  for (const x of joistXs(C)) { const q = more.find((h) => x > h.x0 && x < h.x1); if (q) s += P.R(x - 0.75, q.z1 + 3, x + 0.75, C.z1 - T, 'j'); else if (x > H.x0 && x < H.x1) { s += P.R(x - 0.75, C.z0 + T, x + 0.75, H.z0 - 3, 'j') + P.R(x - 0.75, H.z1 + 3, x + 0.75, C.z1 - T, 'j'); } else s += P.R(x - 0.75, C.z0 + T, x + 0.75, C.z1 - T, 'j'); }
  s += P.R(H.x0, H.z0 - 3, H.x1, H.z0, 'j') + P.R(H.x0, H.z1, H.x1, H.z1 + 3, 'j') + [H.x0 - 3, H.x1 + 1.5].map((x) => (H.z0 < C.girders[0] ? P.R(x, C.z0 + T, x + 1.5, C.girders[0], 'j') : P.R(x, C.girders[1], x + 1.5, C.z1 - T, 'j'))).join('');
  s += P.R(H.x0, H.z0, H.x1, H.z1, 'hatch') + text(P.X((H.x0 + H.x1) / 2), P.Z(H.z0 + 11), 'ACCESS', 'xs', 'middle') + text(P.X((H.x0 + H.x1) / 2), P.Z(H.z0 + 16), 'HATCH', 'xs', 'middle') + text(P.X((H.x0 + H.x1) / 2), P.Z(H.z0 + 21), '30½″ × 26″', 'xs', 'middle');
  for (const q of more) s += P.R(q.x0, q.z1, q.x1, q.z1 + 3, 'j') + [q.x0 - 3, q.x1 + 1.5].map((x) => P.R(x, C.z0 + T, x + 1.5, C.girders[0], 'j')).join('') + P.R(q.x0, q.z0, q.x1, q.z1, 'hatch') + text(P.X((q.x0 + q.x1) / 2), P.Z(q.z0 + 8.5), 'RETURN AIR', 'xs', 'middle');
  C.girders.forEach((z, i) => { s += P.R(C.x0, z - 1.75, C.x1, z + 1.75, 'g'); for (const x of C.posts.xs) s += P.R(x - 6, z - 6, x + 6, z + 6, 'pier') + P.R(x - 1.75, z - 1.75, x + 1.75, z + 1.75, 'post'); s += text(P.X(W) + 34, P.Z(z) + 4, `BEAM ${'AB'[i]}`, 'h'); });
  for (const [x, z] of C.posts.extra || []) s += P.R(x - 6, z - 6, x + 6, z + 6, 'pier') + P.R(x - 1.75, z - 1.75, x + 1.75, z + 1.75, 'post') + leader(P.X(x + 5), P.Z(z), P.X(x + 5 + o.stairPost[0]), P.Z(z + o.stairPost[1]), 'Post under stair foot; joist doubled', 'lb');
  const d = C.drop; s += P.R(d.x - 12, d.z - 12, d.x + 12, d.z + 12, 'cut') + leader(P.X(d.x + 8), P.Z(d.z + 8), P.X(d.x + 30), P.Z(D + 18), '24″ × 24″ opening in slab for sewer tie-in, centred 20′-0″ from the west end');
  s += P.R(o.door[0], -1.6, o.door[1], 0, 'g') + leader(P.X(240), P.Z(-1), P.X(262), P.Z(-13), `Exterior access door ${o.door[2]}`);
  // dimensions
  const xs = C.posts.xs; for (let i = 0; i < 7; i++) s += dim(P.X(xs[i]), P.Z(D) + 72, P.X(xs[i + 1]), P.Z(D) + 72, ft(xs[1] - xs[0]));
  s += dim(P.X(0), P.Z(D) + 72, P.X(xs[0]), P.Z(D) + 72, '') + text(P.X(3), P.Z(D) + 90, ft(xs[0]), 'dt', 'middle') + dim(P.X(0), P.Z(D) + 104, P.X(W), P.Z(D) + 104, '40′-0″');
  s += [[0, C.z0, ''], [C.z0, C.girders[0], ft(C.girders[0] - C.z0)], [C.girders[0], C.girders[1], ft(C.girders[1] - C.girders[0])], [C.girders[1], C.z1, ft(C.z1 - C.girders[1])]].filter((q) => q[2]).map(([a, b, t]) => dim(P.X(0) - 24, P.Z(a), P.X(0) - 24, P.Z(b), t)).join('') + dim(P.X(0) - 52, P.Z(0), P.X(0) - 52, P.Z(D), '20′-0½″');
  s += leader(P.X(330), P.Z(118), P.X(345), P.Z(118), '2×6 joists @ 16″ o.c.', 'lb') + text(P.X(438), P.Z(D) + 24, '↑ PLAN NORTH', 'h', 'middle');
  s += notes(1240, 70, ['#FLOOR', `Finished floor ${RAISE}″ above the existing slab.`, 'Total floor depth 7″: ¾″ oak, ¾″ T&G subfloor, 5½″ joists and beams (flush).', `Clear height under the framing: ${ft(RAISE - 7)}.`,
    '#MEMBERS (Douglas fir-larch No. 2)', 'Joists: 2×6 at 16″ o.c., 6′-3″ spans, in LUS26 or equal hangers. 46% stressed.', `Beams A and B: 4×6, posts at ${ft(xs[1] - xs[0])}. 79% stressed. Splice over posts only.`, 'Ledgers: pressure-treated 2×6, ⅝″ anchors at 32″ o.c. in grouted cells.', `Posts: 16 pressure-treated 4×4 on 12″ × 12″ × 8″ piers, about 2,000 lb each, and one more under the stair foot (about 615 lb).`, 'Design loads: 40 psf live, 20 psf dead.',
    '#WHY THIS LAYOUT', 'One beam line overstresses 2×6 joists (104%). 2×4 joists would save 2″ more but sit at 99%, with a springy floor.', 'The second floor spans wall to wall, so only the foot of the stair bears on this floor.',
    '#SLAB', 'Core the slab at several posts. Needs 3½″ of sound concrete; soil pressure is then about 800 psf. Otherwise pour 16″ × 16″ × 12″ footings.', '10-mil vapour barrier, sealed to the walls.',
    '#CRAWL SPACE', 'Unvented and conditioned: the foam outside the block insulates it (see the insulation sheets); supply air at 1 cfm per 50 sq ft (16 cfm). Keeps the drains from freezing.', o.crawlNote,
    '#WALLS', o.wallNote], 60);
  // section, looking west, 1/2″ = 1′
  const k = 50 / 12, ox = 150, oy = 986 - (RAISE + 4) * k, X = (z) => ox + z * k, Y = (y) => oy - y * k; // z across, y up
  const R = (z0, y0, z1, y1, c) => rect(X(z0), Y(y1), (z1 - z0) * k, (y1 - y0) * k, c);
  let q = text(120, 772, 'SECTION THROUGH THE CRAWL SPACE, LOOKING EAST', 'big2') + text(560, 772, '½″ = 1′-0″', 't');
  q += [[-20, 0], [D, D + 116]].map(([a, b]) => line(X(a), Y(G), X(b), Y(G), 'e').replace('/>', ' stroke-dasharray="6 4" opacity=".6"/>')).join('');
  q += R(0, G - 8, EXT, 6, 'wall') + R(D - EXT, G - 8, D, 6, 'wall') + R(EXT, G, D - EXT, -RAISE, 'conc');
  q += R(EXT, -0.75, D - EXT, 0, 'oak') + R(EXT, -1.5, D - EXT, -0.75, 'ply') + R(EXT, -7, D - EXT, -1.5, 'jside') + R(EXT, -7, EXT + 1.5, -1.5, 'led') + R(D - EXT - 1.5, -7, D - EXT, -1.5, 'led');
  for (const z of C.girders) q += R(z - 1.75, -7, z + 1.75, -1.5, 'g') + R(z - 1.75, 8 - RAISE, z + 1.75, -7, 'post') + R(z - 6, -RAISE, z + 6, 8 - RAISE, 'pier');
  q += R(-3, G - 8, 0, 6, 'foam') + R(D, G - 8, D + 3, 6, 'foam') + R(-o.out, WALL + 7.75, -3, 6, 'step') + R(D + 3, WALL + 7.75, D + o.out, 6, 'step'); // rigid insulation and its facing
  // the ground, raised to 12″ below the subfloor and falling away; the paved porch on it
  const GW = WALL, end = o.out + BENCH.s, py = GW - 3 * (o.porch.depth - o.out) / BENCH.s;
  q += `<polyline points="${[[-20, GW - 0.6], [-o.out, GW]].map(([z, y]) => `${X(z)},${Y(y)}`).join(' ')}" class="e"/><polyline points="${[[D + o.out, GW], [D + 116, GW - 3 * (116 - o.out) / BENCH.s]].map(([z, y]) => `${X(z)},${Y(y)}`).join(' ')}" class="e"/>`;
  q += R(D + o.out, py - 5, D + o.porch.depth, -7, 'step');
  const [t0, t1] = o.drain; q += `<polyline points="${X(t0[0])},${Y(t0[1])} ${X(t1[0])},${Y(t1[1])}" class="waste" stroke-width="${3.5 * k}" opacity=".55"/><polyline points="${X(212)},${Y(-15.6)} ${X(212)},${Y(G - 7)}" class="waste" stroke-width="${4.5 * k}" opacity=".55"/>`;
  q += dim(X(120), Y(-RAISE), X(120), Y(0), `${RAISE}″`, -6) + dim(X(140), Y(-RAISE), X(140), Y(-7), `${RAISE - 7}″ clear`, -6) + dim(X(-12), Y(WALL), X(-12), Y(0), '12¾″', -6);
  q += text(X(48), Y(-21), '3″ drain, ¼″ per foot', 'lb') + text(X(EXT + 50), Y(3), 'FINISHED FIRST FLOOR 0′-0″', 'lb') + text(X(56), Y(-RAISE - 3.2), `EXISTING SLAB −${RAISE}″`, 'xs') + text(X(D + 10), Y(-4), o.porch.text, 't') + text(X(D + o.porch.depth + 4), Y(-19.5), 'New ground (see sheet A4)', 'xs') + text(X(D + 4), Y(G - 3.5), 'Existing ground', 'xs');
  return sheet('S1', 'Raised floor framing', 'Plan ¼″ = 1′-0″ on 17 × 11 paper', s + q, o.name);
}

const css = `@page{size:17in 11in;margin:0}body{margin:0}svg{width:17in;height:11in;display:block;page-break-after:always;font-family:'Helvetica Neue',Arial,sans-serif}svg:last-child{page-break-after:auto}
line,rect,polyline{fill:none;stroke:#222;stroke-width:1;vector-effect:none}.b{stroke-width:1.6}.wall{fill:#c9ccd0;stroke-width:1.4}.in{fill:#fff;stroke-width:.8}.w2{fill:#eceef0;stroke-width:.8}.wet{fill:#cfe3f5;stroke-width:1}
.j{fill:#f0dfc2;stroke:#8a6a3a;stroke-width:.6}.jl{stroke:#b9b9b9;stroke-width:1.6}.jside{fill:#f6ead4;stroke:#8a6a3a;stroke-width:.6}.led{fill:#cfcb97;stroke:#6b6a35;stroke-width:.6}.g{fill:#d9a968;stroke:#6b4a1e;stroke-width:.9}.pier{fill:#dcdcd8;stroke:#555;stroke-width:.8}.post{fill:#8a5a2b;stroke:#3d2712;stroke-width:.7}.conc{fill:#d5d5d1}.oak{fill:#c9a97c;stroke-width:.4}.ply{fill:#e6d3ae;stroke-width:.4}.foam{fill:#bcd6e8;stroke:#4a7da3;stroke-width:.6}.step{fill:#e7e3dd;stroke-width:.7}
.hatch{fill:#fff;stroke-dasharray:4 3}.cut{stroke:#b3261e;stroke-width:1.6;stroke-dasharray:6 4}.ghost{stroke:#bbb;stroke-width:.7}.fx{fill:#fff;stroke:#444;stroke-width:1}.lev{stroke:#b5bcc4;stroke-width:1;stroke-dasharray:5 4}.e{stroke-width:2;stroke:#5a7a3a}
.waste{stroke:#2f8f57;stroke-linecap:round}.vent{stroke:#e09a2b;stroke-linecap:round}.old{stroke:#8a5a3a}.cold{stroke:#2a62d6}.waste,.vent,.old,.cold{stroke-width:attr(stroke-width)}
.vd{fill:#e09a2b;stroke:#8a5a10}.stk{fill:#2f8f57;stroke:#14532d}.co{fill:#fff;stroke:#14532d;stroke-width:1.4}.cot{font-size:7.5px;font-weight:700;fill:#14532d}.tagb{fill:#fff;stroke:#14532d;stroke-width:.8}.tg{font-size:10px;fill:#14532d;font-weight:600}
.d{stroke:#555;stroke-width:.7}.t{font-size:11.5px;fill:#222}.dt{font-size:11.5px;fill:#222}.xs{font-size:9px;fill:#333}.lb{font-size:12px;font-weight:600;fill:#222}.g1{font-size:11.5px;font-weight:700;fill:#1d6b3e}.old1{font-size:12px;font-weight:700;fill:#8a5a3a}.h{font-size:12.5px;font-weight:700;fill:#111}.ti{font-size:17px;font-weight:700}.big{font-size:20px;font-weight:700}.big2{font-size:15px;font-weight:700}.no{font-size:34px;font-weight:800}.w{font-size:10px;fill:#b3261e;font-weight:700}`.replace('.waste,.vent,.old,.cold{stroke-width:attr(stroke-width)}', '');
// sheets: SVG strings; out: the PDF's path; shots: a folder for a PNG of each sheet (optional)
export async function writePdf(sheets, out, shots, prefix = 'sheet') {
  const require = createRequire(import.meta.url), { chromium } = require('playwright');
  // (a class's stroke-width would beat the attribute, so give the pipes theirs inline)
  const html = `<!DOCTYPE html><meta charset="utf-8"><style>${css}</style>${sheets.join('')}`.replace(/(<polyline|<line)([^>]*class="(?:waste|vent|old|cold)")([^>]*?)stroke-width="([\d.]+)"/g, '$1$2$3style="stroke-width:$4"');
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1632, height: 1056 } });
  await p.setContent(html);
  await p.pdf({ path: out, width: '17in', height: '11in', printBackground: true });
  if (shots) for (const [i, el] of (await p.$$('svg')).entries()) await el.screenshot({ path: `${shots}/${prefix}${i + 1}.png` });
  await b.close();
}
