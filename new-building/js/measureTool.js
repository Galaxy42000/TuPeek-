import * as THREE from 'three';
import { fig as inches } from './drawingPen.js';
import { IN } from './units.js';

// a size as written on the sheet; on the site plan, in tenths of a foot (its map is no finer)
const fig = (v, k = 1) => (k < 0.15 ? `${(v / 12).toFixed(1)}′` : inches(v));

// The blueprint's Measure tool: two clicks make a dimension, which stays on that sheet until it
// is erased. The dimensions are drawn over the canvas (an SVG), in their own color. Positions
// are sheet coordinates: inches to the right (u) and up (v) across the drawing.
//
// Clicks catch the corners and lines of the drawing near them, only those that can be seen.
// What is kept is one small record per dimension, for each view and sheet:
//   on claude.ai   in the page's shared data (collection measures/<view>/<sheet>)
//   anywhere else  in this browser (localStorage)
//   { a: [u, v], b: [u, v], axis: 'u' | 'v' | null (straight across, straight up, or as it lies),
//     off: how far to the side its line stands, k: how many times enlarged the drawing is, at }
const KEY = 'tupeek-measures', NS = 'http://www.w3.org/2000/svg', CELL = 12, MOST = 300;
const svg = (tag, attrs = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...kids); return e; };
const num = (v) => Number.isFinite(v) && Math.abs(v) < 1e6;
const pair = (p) => Array.isArray(p) && p.length === 2 && p.every(num);
// a record from outside this file: only what we know, or nothing
const clean = (d) => (d && pair(d.a) && pair(d.b) ? { a: [...d.a], b: [...d.b], axis: ['u', 'v'].includes(d.axis) ? d.axis : null, off: num(d.off) ? d.off : 0, k: num(d.k) && d.k > 0 ? d.k : 1, at: num(d.at / 1e7) ? d.at : 0 } : null);
const dot = (p, q) => p[0] * q[0] + p[1] * q[1];
// the direction a dimension runs, and its length on the sheet
function run({ a, b, axis }) {
  const w = [b[0] - a[0], b[1] - a[1]], L = axis === 'u' ? Math.abs(w[0]) : axis === 'v' ? Math.abs(w[1]) : Math.hypot(...w);
  return { L, d: axis === 'u' ? [Math.sign(w[0]) || 1, 0] : axis === 'v' ? [0, Math.sign(w[1]) || 1] : L ? [w[0] / L, w[1] / L] : [1, 0] };
}

// get(): { on: blueprint mode, room, sheet, view: the entry's id }; ui: the panel's parts
export function createMeasure({ canvas, layer, ortho, get, ui, onToggle = () => {} }) {
  const pic = svg('svg', { class: 'measure-layer', 'aria-hidden': 'true' }), kept = svg('g'), live = svg('g');
  pic.append(kept, live);
  layer.append(pic);
  let on = false, first = null, cursor = null, list = new Map(), key = '', index = null, shown = '', drag = null, queued = false, touch = false;
  const undo = new Map(); // key -> the lists before each change
  const say = (t) => { ui.status.textContent = t; };

  // ---------- the sheet's own coordinates ----------
  const frame = () => {
    ortho.updateMatrixWorld();
    const e = ortho.matrixWorld.elements, r = new THREE.Vector3(e[0], e[1], e[2]), up = new THREE.Vector3(e[4], e[5], e[6]), into = new THREE.Vector3(-e[8], -e[9], -e[10]);
    for (const w of [r, up, into]) w.set(...w.toArray().map((x) => (Math.abs(x) < 1e-3 ? 0 : x))).normalize(); // (the plan's camera is a hair off straight down)
    const W = canvas.clientWidth, H = canvas.clientHeight;
    return { r, up, into, W, H, per: (ortho.top - ortho.bottom) / ortho.zoom / IN / H, u: ortho.position.dot(r) / IN, v: ortho.position.dot(up) / IN };
  };
  const toPx = (f, [u, v]) => [f.W / 2 + (u - f.u) / f.per, f.H / 2 - (v - f.v) / f.per];
  const toSheet = (f, x, y) => [f.u + (x - f.W / 2) * f.per, f.v - (y - f.H / 2) * f.per];
  // how many times enlarged the drawing is there: the details are, each on its own
  const cellAt = ([u, v]) => (get().room?.drawn?.userData.cells || []).find((c) => u >= c.x0 && u <= c.x1 && v >= c.y0 && v <= c.y1);

  // ---------- corners and lines to catch ----------
  // [u1, v1, depth1, u2, v2, depth2, flat]; flat: drawn over everything, so never hidden
  function lines(f) {
    const { room } = get(), out = [], p = [new THREE.Vector3(), new THREE.Vector3()], cuts = room.bp?.planes || [];
    const put = (a, b, flat) => {
      if (!flat) for (const c of cuts) { const s = c.distanceToPoint(a), t = c.distanceToPoint(b), e = 1e-4; if (s < -e && t < -e) return; if (s < -e) a.lerp(b, s / (s - t)); else if (t < -e) b.lerp(a, t / (t - s)); }
      out.push([...[a, b].flatMap((q) => [q.dot(f.r) / IN, q.dot(f.up) / IN, q.dot(f.into) / IN]), flat]);
    };
    const visit = (o) => {
      if (!o.visible || o === room.env || o === room.drawn) return;
      if (o.isLineSegments && o.material.visible !== false) {
        const at = o.geometry.attributes.position;
        for (let i = 0; i + 1 < (at?.count || 0); i += 2) { p.forEach((q, j) => q.fromBufferAttribute(at, i + j).applyMatrix4(o.matrixWorld)); put(p[0], p[1], o.material.depthTest === false || !!o.material.isLineDashedMaterial); }
      }
      for (const c of o.children) visit(c);
    };
    if (room.root.visible) { room.root.updateMatrixWorld(true); visit(room.root); for (const o of [room.plan?.group, room.plan2?.group, room.gradeLine]) if (o?.parent?.isScene) visit(o); }
    for (const s of room.drawn?.userData.snaps || []) out.push([s[0], s[1], 0, s[2], s[3], 0, true]);
    return out;
  }
  function build(f) {
    const segs = lines(f), at = new Map(), file = (i, j, n) => { const k = `${i},${j}`; (at.get(k) || at.set(k, []).get(k)).push(n); };
    segs.forEach((s, n) => {
      const L = Math.hypot(s[3] - s[0], s[4] - s[1]), N = Math.ceil(L / (CELL / 2)) || 1; let last = '';
      for (let q = 0; q <= N; q++) { const i = Math.floor((s[0] + ((s[3] - s[0]) * q) / N) / CELL), j = Math.floor((s[1] + ((s[4] - s[1]) * q) / N) / CELL); if (`${i},${j}` !== last) { last = `${i},${j}`; file(i, j, n); } }
    });
    return { segs, at };
  }
  const ray = new THREE.Raycaster();
  const inScene = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  // can this spot of the model be seen, or does something stand in front of it?
  function seen(f, u, v, depth) {
    const { room } = get(), from = f.into.dot(ortho.position) / IN;
    ray.set(new THREE.Vector3().addScaledVector(f.r, u * IN).addScaledVector(f.up, v * IN).addScaledVector(f.into, from * IN), f.into);
    ray.near = 0; ray.far = Math.max(0, (depth - from - 0.6) * IN);
    const cuts = room.bp?.planes || [];
    return !ray.intersectObject(room.root, true).some((h) => h.object.isMesh && !h.object.material?.transparent && inScene(h.object) && cuts.every((c) => c.distanceToPoint(h.point) > -1e-4));
  }
  // the corner or line nearest a spot on the sheet: { at, corner }, or null
  function catchAt(f, p, straight) {
    index ??= build(f);
    const R = (touch ? 20 : 11) * f.per, near = new Set(), points = [], onLine = [], m = Math.min(R, CELL * 20);
    for (let i = Math.floor((p[0] - m) / CELL); i <= Math.floor((p[0] + m) / CELL); i++) for (let j = Math.floor((p[1] - m) / CELL); j <= Math.floor((p[1] + m) / CELL); j++) for (const n of index.at.get(`${i},${j}`) || []) near.add(n);
    for (const n of near) {
      const s = index.segs[n], a = [s[0], s[1]], b = [s[3], s[4]], w = [b[0] - a[0], b[1] - a[1]], LL = dot(w, w);
      const point = (q, depth, to, bias = 0) => { const D = Math.hypot(q[0] - p[0], q[1] - p[1]); if (D < R) to.push({ D: D + bias, q, depth, flat: s[6] }); };
      point(a, s[2], points); point(b, s[5], points);
      if (LL < 1e-6) continue;
      const along = (t) => [[a[0] + w[0] * t, a[1] + w[1] * t], s[2] + (s[5] - s[2]) * t];
      const t = Math.min(1, Math.max(0, dot([p[0] - a[0], p[1] - a[1]], w) / LL));
      point(...along(t), onLine, R * 0.35);
      // where the line is straight across from, or above or below, the first point
      if (straight) for (const k of [0, 1]) if (Math.abs(w[k]) > 1e-6) { const q = (straight[k] - a[k]) / w[k]; if (q >= 0 && q <= 1) point(...along(q), onLine); }
    }
    for (const [found, corner] of [[points, true], [onLine, false]]) {
      const tried = new Set();
      for (const c of found.sort((x, y) => x.D - y.D)) {
        const id = `${c.q.map((x) => x.toFixed(2))}|${c.depth.toFixed(0)}`;
        if (tried.has(id)) continue;
        if (tried.size > 7) break;
        tried.add(id);
        if (c.flat || seen(f, ...c.q, c.depth)) return { at: c.q, corner };
      }
    }
    return null;
  }
  // where a pointer lands, with help: a corner, a line, or straight across or up from the first point
  function land(x, y, shift) {
    const f = frame(), p = toSheet(f, x, y), hit = catchAt(f, p, first);
    if (hit) return hit;
    if (first && !ui.straight.checked && !shift) { const w = [p[0] - first[0], p[1] - first[1]], T = Math.tan(THREE.MathUtils.degToRad(4)); if (Math.abs(w[1]) < Math.abs(w[0]) * T) p[1] = first[1]; else if (Math.abs(w[0]) < Math.abs(w[1]) * T) p[0] = first[0]; }
    return { at: p, corner: false, free: true };
  }
  function between(a, b, shift) {
    const w = [Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])], c = cellAt(a);
    return { a: [...a], b: [...b], axis: ui.straight.checked || shift ? (w[0] >= w[1] ? 'u' : 'v') : null, off: 0, k: c?.s ?? 1, at: Date.now() };
  }

  // ---------- drawing ----------
  function dimension(f, id, m, pending = false) {
    const { L, d } = run(m), n = [-d[1], d[0]], at = (t, o) => toPx(f, [m.a[0] + d[0] * t + n[0] * o, m.a[1] + d[1] * t + n[1] * o]);
    const p = at(0, m.off), q = at(L, m.off), len = Math.hypot(q[0] - p[0], q[1] - p[1]), dir = len ? [(q[0] - p[0]) / len, (q[1] - p[1]) / len] : [1, 0], T = [(dir[0] - dir[1]) * 6, (dir[1] + dir[0]) * 6];
    const ln = (a, b, c) => svg('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], ...(c ? { class: c } : {}) }), str = fig(L / m.k, m.k);
    const g = svg('g', { class: pending ? 'dim pending' : 'dim' });
    for (const [from, to] of [[toPx(f, m.a), p], [toPx(f, m.b), q]]) if (Math.hypot(from[0] - to[0], from[1] - to[1]) > 2) g.append(ln(from, to, 'ext'));
    g.append(ln(p, q));
    for (const e of [p, q]) g.append(ln([e[0] - T[0], e[1] - T[1]], [e[0] + T[0], e[1] + T[1]]));
    // the figure reads along the line from the bottom or the right, or stands beside a short one
    let turn = (Math.atan2(dir[1], dir[0]) * 180) / Math.PI;
    if (turn > 90.01) turn -= 180; else if (turn <= -89.99) turn += 180;
    const wide = str.length * 7.6, short = wide + 16 > len, s = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], label = svg('g', { transform: `translate(${s[0].toFixed(1)} ${s[1].toFixed(1)}) rotate(${turn.toFixed(2)})` }), y = -9;
    const x = short ? len / 2 + wide / 2 + 12 : 0;
    if (!pending) {
      const grip = svg('rect', { class: 'grip', x: -Math.max(len, 24) / 2, y: -7, width: Math.max(len, 24), height: 14 }), word = svg('rect', { class: 'grip', x: x - wide / 2 - 4, y: y - 9, width: wide + 8, height: 18 });
      for (const r of [grip, word]) r.dataset.move = id;
      label.append(grip, word);
    }
    label.append(svg('text', { x, y }, str));
    if (!pending) { const c = x + wide / 2 + 13, off = svg('g', { class: 'off', transform: `translate(${c.toFixed(1)} ${y})` }, svg('circle', { class: 'hit', r: 14 }), svg('circle', { r: 8 }), svg('path', { d: 'M-3-3 3 3M3-3-3 3' })); off.dataset.erase = id; off.append(svg('title', {}, `Erase ${str}`)); label.append(off); }
    g.append(label);
    return g;
  }
  function draw(force) {
    const f = frame(), now = `${get().on}|${key}|${f.u.toFixed(3)}|${f.v.toFixed(3)}|${f.per.toFixed(6)}|${f.W}|${f.H}`;
    if (!force && now === shown) return;
    shown = now;
    kept.replaceChildren(...(get().on ? [...list].map(([id, m]) => dimension(f, id, m)) : []));
    const bits = [];
    if (on && cursor && get().on) {
      const c = toPx(f, cursor.at);
      if (first) bits.push(dimension(f, '', between(first, cursor.at, cursor.shift), true));
      bits.push(cursor.corner ? svg('rect', { class: 'mark', x: c[0] - 5, y: c[1] - 5, width: 10, height: 10 }) : svg('circle', { class: cursor.free ? 'mark free' : 'mark', cx: c[0], cy: c[1], r: 4.5 }));
    }
    if (on && first) { const c = toPx(f, first); bits.push(svg('circle', { class: 'mark set', cx: c[0], cy: c[1], r: 3.5 })); }
    live.replaceChildren(...bits);
  }
  function refresh() {
    ui.undo.disabled = !undo.get(key)?.length;
    ui.clear.disabled = !list.size;
    draw(true);
  }
  const ask = () => say(first ? 'Click the second point.' : list.size ? 'Click the first point. × erases a dimension; drag one to move it aside.' : 'Click the first point.');

  // ---------- keeping them ----------
  let db = null, may = true, stop = null, waiting = new Map();
  const memory = new Map(); // key -> Map, for a page that can't keep them
  const local = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const link = window.claude?.use ? (async () => {
    db = await window.claude.use('db').catch(() => null);
    if (db) may = (await window.claude.use('user').then((u) => u?.can('data.write')).catch(() => null)) !== false;
  })() : null;
  const take = (all) => { list = new Map(Object.entries(all).map(([id, d]) => [id, clean(d)]).filter(([, d]) => d).sort((x, y) => x[1].at - y[1].at).slice(-MOST)); for (const [id, v] of waiting) if (v) list.set(id, v); else list.delete(id); refresh(); };
  async function open(k) {
    stop?.(); stop = null; waiting = new Map();
    list = new Map();
    if (link) { await link; if (k !== key) return; }
    if (!db) return take(memory.get(k) ?? local()[k] ?? {});
    if (memory.has(k)) take(memory.get(k));
    const [view, sheet] = k.split('|');
    stop = db.collection(`measures/${view}/${sheet}`).onSnapshot((s) => { if (k === key && !memory.has(k)) take(Object.fromEntries(s.docs.map((d) => [d.id, d.data()]))); }, () => { if (k === key) say('Kept dimensions can’t be reached. Reload the page to see them.'); });
  }
  // change the list: [[id, record or null], …]
  function change(edits, again = false) {
    const k = key;
    if (!again) { const u = undo.get(k) || undo.set(k, []).get(k); u.push(edits.map(([id]) => [id, list.get(id) ?? null])); if (u.length > 100) u.shift(); }
    for (const [id, v] of edits) if (v) list.set(id, v); else list.delete(id);
    refresh();
    if (!db || !may) {
      const all = Object.fromEntries(list);
      if (!db) { try { const s = local(); if (list.size) s[k] = all; else delete s[k]; localStorage.setItem(KEY, JSON.stringify(s)); return; } catch { /* no storage here */ } }
      memory.set(k, all);
      return;
    }
    const [view, sheet] = k.split('|'), col = db.collection(`measures/${view}/${sheet}`);
    for (const [id, v] of edits) {
      waiting.set(id, v);
      (v ? col.doc(id).set(v) : col.doc(id).delete()).then(() => { if (k === key && waiting.get(id) === v) waiting.delete(id); }, () => { // this page can't save: keep them here until it is closed
        if (k !== key) return;
        may = false; memory.set(k, Object.fromEntries(list)); say('This dimension shows until you leave the page, but could not be saved.');
      });
    }
  }

  // ---------- the pointer ----------
  function click(x, y, e = {}) {
    if (!on) return;
    touch = e.pointerType === 'touch';
    const c = land(x, y, e.shiftKey);
    if (!first) { first = c.at; cursor = { ...c, shift: e.shiftKey }; ask(); draw(true); return; }
    if (cellAt(first) !== cellAt(c.at)) { say('Pick both points in the same drawing: each is at its own scale.'); return; }
    const m = between(first, c.at, e.shiftKey), size = run(m).L / m.k;
    if (size < 0.05) { say('That is the same point. Click the second point.'); return; }
    first = null; cursor = null;
    change([[`d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, m]]);
    say(`${fig(size, m.k)} added. Click the first point of the next one.`);
  }
  const moved = (e) => {
    if (drag) {
      if (!drag.going && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.going = true;
      const f = frame(), m = list.get(drag.id), p = toSheet(f, e.clientX, e.clientY);
      if (!m) { drag = null; return; }
      const { d } = run(m), n = [-d[1], d[0]], off = drag.off + dot([p[0] - drag.from[0], p[1] - drag.from[1]], n);
      list.set(drag.id, { ...m, off: Math.abs(off) < 5 * f.per ? 0 : off });
      draw(true);
      return;
    }
    if (!on || e.pointerType === 'touch' || queued) return;
    if (e.target !== canvas && !e.target.dataset?.move) { if (cursor) { cursor = null; draw(true); } return; }
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (!on || e.buttons) return;
      touch = false;
      cursor = { ...land(e.clientX, e.clientY, e.shiftKey), shift: e.shiftKey };
      if (first && cellAt(first) !== cellAt(cursor.at)) say('Pick both points in the same drawing: each is at its own scale.');
      else if (first) { const m = between(first, cursor.at, e.shiftKey); say(`Click the second point · ${fig(run(m).L / m.k, m.k)}`); }
      draw(true);
    });
  };
  window.addEventListener('pointermove', moved);
  pic.addEventListener('pointerdown', (e) => {
    const gone = e.target.closest('[data-erase]'), held = e.target.closest('[data-move]');
    if (gone) { const m = list.get(gone.dataset.erase); if (m) { change([[gone.dataset.erase, null]]); say(`${fig(run(m).L / m.k, m.k)} erased. Undo brings it back.`); } }
    else if (held) { const m = list.get(held.dataset.move); drag = { id: held.dataset.move, was: m, off: m.off, x: e.clientX, y: e.clientY, from: toSheet(frame(), e.clientX, e.clientY) }; }
    e.preventDefault();
  });
  const drop = (e) => { if (!drag) return; const { id, was, going, x, y } = drag; if (!going) { drag = null; if (e.type === 'pointerup') click(x, y, e); return; } const m = list.get(id); drag = null; if (m && m.off !== was.off) { list.set(id, was); change([[id, m]]); } };
  window.addEventListener('pointerup', drop);
  window.addEventListener('pointercancel', drop);
  pic.addEventListener('wheel', (e) => { canvas.dispatchEvent(new WheelEvent('wheel', e)); e.preventDefault(); }, { passive: false }); // zoom over a dimension too

  // ---------- the controls ----------
  function toggle(v = !on) {
    v = v && get().on;
    if (v === on) return;
    on = v; first = cursor = null; index = null;
    document.body.classList.toggle('measuring', on);
    ui.button.classList.toggle('active', on); ui.button.setAttribute('aria-pressed', on); ui.bar.hidden = !on;
    ask(); refresh(); onToggle(on);
  }
  function back() { const e = undo.get(key)?.pop(); if (!e) return; first = null; change(e, true); say('Undone.'); refresh(); }
  ui.button.addEventListener('click', () => toggle());
  ui.undo.addEventListener('click', back);
  ui.clear.addEventListener('click', () => { const n = list.size; first = null; change([...list.keys()].map((id) => [id, null])); say(`${n} erased from this sheet. Undo brings ${n === 1 ? 'it' : 'them'} back.`); });
  ui.straight.addEventListener('change', () => draw(true));
  document.addEventListener('change', () => { index = null; }); // layers switched: other lines to catch

  return {
    get on() { return on; },
    click, toggle,
    // the sheet, or the view, changed
    show() {
      const { room, sheet, view, on: bp } = get(), k = bp && room ? `${view}|${sheet}` : '';
      index = null;
      if (!bp) toggle(false);
      if (k === key) return refresh();
      key = k; first = cursor = null;
      if (k) { open(k); if (on) ask(); } else { stop?.(); stop = null; list = new Map(); }
      return refresh();
    },
    frame: () => draw(false),
    // a key was pressed; true: it was for the tool
    key(e) {
      if (!get().on) return false;
      if (e.key === 'Escape' && on) { if (first) { first = null; ask(); draw(true); } else toggle(false); return true; }
      if (e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey) && on) { back(); e.preventDefault(); return true; }
      if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey) { toggle(); return true; }
      return false;
    },
  };
}
