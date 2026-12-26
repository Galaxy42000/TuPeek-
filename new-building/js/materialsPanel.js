// The Materials box: a version's materials list, itemized, with brands, that people can edit.
// The lists are rooms/estimate9.js (made by estimate/make_v9.py) and rooms/estimate12.js (made by
// estimate/make_v12.py), each kept apart under its `key` (v9, v12-shell). Only what someone changes
// is kept, one small record per line, so a new estimate still reaches the lines nobody touched:
//   on claude.ai   in the page's shared data (collection materials/<key>/changes)
//   anywhere else  in this browser (localStorage)

const RATES = '_rates';
const usd = (n) => `${n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const plain = (n) => (Number.isInteger(n) ? String(n) : String(+n.toFixed(2)));
const num = (v) => { const n = parseFloat(String(v).replace(/[$,%\s]/g, '')); return Number.isFinite(n) && n >= 0 ? Math.min(n, 1e7) : null; };
const text = (v) => String(v ?? '').trim().slice(0, 300);
const BASIS = { 'Online price': 'Price seen online, December 2026', 'My estimate': 'Budget figure, not a quote', Allowance: 'Allowance: not designed or chosen yet', 'Not priced yet': 'Not priced yet' };
const FIELDS = { qty: num, price: num, name: text, unit: text, brand: text, product: text, note: text };

function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k in e && k !== 'list') e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids);
  return e;
}

export function createMaterials(EST, { onChange = () => {}, onClose = () => {} } = {}) {
  const KEY = `materials-${EST.key}`;
  const base = new Map();
  for (const s of EST.sections) for (const i of s.items) base.set(i.id, { ...i, sec: s.id });
  const SECTIONS = new Map(EST.sections.map((s) => [s.id, s.name]));

  // a saved record comes from outside this file: keep only the fields and kinds of value we know
  function clean(id, d) {
    if (!d || typeof d !== 'object') return null;
    const o = {};
    if (id === RATES) {
      for (const k of ['tax', 'contingency']) if (num(d[k]) !== null && num(d[k]) <= 1) o[k] = num(d[k]);
      return Object.keys(o).length ? o : null;
    }
    for (const [k, f] of Object.entries(FIELDS)) if (k in d && f(d[k]) !== null) o[k] = f(d[k]);
    if (d.off === true) o.off = true;
    if (!base.has(id)) {
      if (!d.added || !SECTIONS.has(d.sec)) return null;
      Object.assign(o, { added: true, sec: d.sec, at: num(d.at) ?? 0 });
    }
    return Object.keys(o).length ? o : null;
  }

  // ---------- where changes are kept ----------
  function localStore(onData) {
    let all = {};
    try { all = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* no storage, or damaged */ }
    onData(all);
    return {
      save(id, v) {
        if (v) all[id] = v; else delete all[id];
        try { localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch { return false; }
      },
    };
  }

  const changes = new Map(), drafts = new Map(), open = new Set(), detail = new Set(), rows = new Map();
  let undo = [], mode = 'part', find = '', store = null, editable = false, moving = false;

  const line = (id) => {
    const b = base.get(id), c = drafts.get(id) ?? changes.get(id);
    return { name: 'New item', brand: '', product: '', by: '', marks: [], qty: 1, unit: 'each', price: 0, basis: '', note: '', ...b, ...c, id };
  };
  const ids = () => [...base.keys(), ...[...changes].filter(([, c]) => c.added).sort((a, b) => a[1].at - b[1].at).map(([id]) => id)];
  const cost = (l) => (l.off ? 0 : l.qty * l.price);
  const rates = () => ({ tax: EST.tax, contingency: EST.contingency, ...(drafts.get(RATES) ?? changes.get(RATES)) });
  const sum = (materials, r) => { const tax = materials * r.tax, cont = (materials + tax) * r.contingency; return { materials, tax, cont, total: materials + tax + cont }; };
  const ORIGINAL = sum([...base.values()].reduce((t, i) => t + i.qty * i.price, 0), EST).total;

  // ---------- the panel ----------
  const el = {};
  const pct = (k, label) => h('label', { class: 'mat-rate' }, `${label} `, el[k] = h('input', { id: `mat-${k}`, inputMode: 'decimal', autocomplete: 'off', oninput: () => rateDraft(k), onchange: () => rateDone(k), onblur: () => endDraft(RATES) }), '%');
  const panel = h('aside', { id: 'materials', class: 'panel', hidden: true, 'aria-label': 'Materials list' },
    h('div', { class: 'mat-head' }, h('strong', {}, EST.title ?? `Materials list · ${EST.version}`), h('button', { class: 'icon', 'aria-label': 'Close the materials list', onclick: () => onClose() }, '×')),
    h('div', { class: 'mat-scroll' },
      h('div', { class: 'mat-total' }, el.total = h('b'), el.range = h('span')),
      el.diff = h('p', { class: 'mat-diff' }),
      h('dl', { class: 'mat-sums' },
        h('dt', {}, 'Materials'), el.sumM = h('dd'),
        h('dt', {}, pct('tax', 'Sales tax')), el.sumT = h('dd'),
        h('dt', {}, pct('contingency', 'Contingency')), el.sumC = h('dd')),
      h('div', { class: 'mat-tools' },
        el.find = h('input', { id: 'mat-find', type: 'search', placeholder: 'Find an item or brand', 'aria-label': 'Find an item or brand', autocomplete: 'off', oninput: () => { find = el.find.value.trim().toLowerCase(); draw(); } }),
        el.mode = h('select', { id: 'mat-mode', 'aria-label': 'Group by', onchange: () => { mode = el.mode.value; draw(); } }, h('option', { value: 'part' }, 'By part of the house'), h('option', { value: 'brand' }, 'By brand'))),
      el.groups = h('div', { class: 'mat-groups' }),
      h('div', { class: 'mat-tools' },
        el.undo = h('button', { onclick: undoLast }, 'Undo'),
        el.csv = h('button', { onclick: download }, 'Download for Excel'),
        el.reset = h('button', { onclick: resetAll }, 'Reset all')),
      h('p', { class: 'hint' }, 'Tap a group to open it. Change a quantity or a price and the totals follow; “Details” has the brand, product and notes. Untick a line to leave it out.'),
      h('p', { class: 'hint' }, `${EST.scope ?? 'Materials only, no labor. The block walls, slab, electric meter, well and septic system are there now. The driveway, landscaping and the north steps down the bank are not included.'} Changes here do not change the drawing.`)),
    el.state = h('p', { class: 'mat-state', role: 'status' }));
  panel.addEventListener('keydown', (e) => {
    e.stopPropagation(); // (W A S D are the walk keys)
    if (e.key === 'Enter' && e.target.matches('input:not([type=checkbox]):not([type=search])')) e.target.blur();
  });

  // ---------- lines ----------
  function makeRow(id) {
    const r = { id }, b = base.get(id);
    const field = (k, props = {}) => (r[k] = h(k === 'note' ? 'textarea' : 'input', { id: `mat-${id}-${k}`, autocomplete: 'off', ...props,
      oninput: () => draft(id, k, r[k].value), onchange: () => done(id), onblur: () => endDraft(id) }));
    const row = (label, k) => h('label', {}, h('span', {}, label), field(k));
    r.el = h('div', { class: 'mi' },
      r.on = h('input', { type: 'checkbox', id: `mat-${id}-on`, title: 'Count this line in the total', onchange: () => { set(id, { off: !r.on.checked }); } }),
      h('div', { class: 'mi-main' },
        h('div', { class: 'mi-top' }, r.title = h('span', { class: 'mi-name' }), r.cost = h('b')),
        h('div', { class: 'mi-nums' }, field('qty', { inputMode: 'decimal' }), r.unitText = h('span', { class: 'mi-unit' }), h('span', {}, '× $'), field('price', { inputMode: 'decimal' }),
          r.more = h('button', { class: 'mi-more', onclick: () => { if (detail.has(id)) detail.delete(id); else detail.add(id); patch(id); } })),
        r.brandText = h('div', { class: 'mi-brand' }),
        r.detail = h('div', { class: 'mi-detail' },
          row('Item', 'name'), row('Brand', 'brand'), row('Product', 'product'), row('Unit', 'unit'), row('Notes', 'note'),
          r.facts = h('p', { class: 'hint' }),
          r.back = h('button', { onclick: () => commit([[id, null]]) }, b ? 'Put back the original' : 'Delete this line'))));
    rows.set(id, r);
    return r;
  }
  function patch(id) {
    const r = rows.get(id), l = line(id), b = base.get(id), c = changes.get(id);
    if (!r) return;
    const put = (e, v) => { if (e !== document.activeElement && e.value !== v) e.value = v; e.disabled = !editable; };
    put(r.qty, plain(l.qty)); put(r.price, plain(l.price));
    for (const k of ['name', 'brand', 'product', 'unit', 'note']) put(r[k], l[k]);
    r.on.checked = !l.off; r.on.disabled = !editable; r.back.disabled = !editable;
    r.on.setAttribute('aria-label', `Count ${l.name} in the total`);
    r.qty.setAttribute('aria-label', `Quantity of ${l.name}`); r.price.setAttribute('aria-label', `Price of ${l.name}, dollars per ${l.unit}`);
    r.title.textContent = l.name; r.unitText.textContent = l.unit;
    r.cost.textContent = l.off ? 'Left out' : l.price ? usd(cost(l)) : 'No price yet';
    r.brandText.textContent = [l.brand, l.product].filter(Boolean).join(' · ');
    if (l.brand && l.by === 'me' && !(c && ('brand' in c || 'product' in c))) r.brandText.append(' ', h('i', {}, 'suggested'));
    r.el.classList.toggle('off', !!l.off); r.el.classList.toggle('changed', !!c);
    const shown = detail.has(id);
    r.detail.hidden = !shown; r.more.textContent = shown ? 'Close' : 'Details'; r.more.setAttribute('aria-expanded', shown); r.more.setAttribute('aria-label', `${shown ? 'Close details of' : 'Details of'} ${l.name}`);
    r.back.hidden = !!b && !c;
    const facts = [];
    if (b) {
      facts.push(c && 'price' in c ? `Your price. The original was $${plain(b.price)}.` : `${BASIS[b.basis] ?? b.basis}.`);
      if (c && 'qty' in c) facts.push(`Your quantity. The original was ${plain(b.qty)}.`);
      else if (b.waste) facts.push(`Measured ${b.measured.toLocaleString('en-US')} ${b.unit}, plus ${Math.round(b.waste * 100)}% for waste.`);
    } else facts.push('Added by hand.');
    r.facts.textContent = facts.join(' ');
  }

  // ---------- groups (each one's bar is its share of the dearest group) ----------
  // A list can be in parts (EST.parts; each section names its own): each gets a heading with its
  // own total, tax and contingency included, over its sections.
  const groups = new Map(), parts = new Map((EST.parts || []).map((p) => [p.id, { ...p }]));
  const partOf = new Map(EST.sections.map((s) => [s.id, s.part]));
  for (const p of parts.values()) p.el = h('div', { class: 'mg-part' }, h('h3', {}, p.name), p.cost = h('b'), p.sub = h('span'));
  function grouped() {
    const out = new Map(), q = find;
    if (mode === 'part') for (const [id, name] of SECTIONS) out.set(id, { name, ids: [] });
    for (const id of ids()) {
      const l = line(id), saved = { ...base.get(id), ...changes.get(id) }; // (a brand moves its line once it is entered, not letter by letter)
      const key = mode === 'part' ? l.sec : `b:${(saved.brand || '').toLowerCase()}`;
      if (!out.has(key)) out.set(key, { name: saved.brand || 'No brand chosen', ids: [] });
      if (q && !detail.has(id) && !`${l.name} ${l.brand} ${l.product} ${l.marks.join(' ')}`.toLowerCase().includes(q)) continue;
      out.get(key).ids.push(id);
    }
    let list = [...out].map(([key, g]) => ({ key, ...g })).filter((g) => g.ids.length || (!q && mode === 'part'));
    if (mode === 'brand') list = list.sort((a, b) => (a.key === 'b:') - (b.key === 'b:') || a.name.localeCompare(b.name));
    return list;
  }
  let drawn = '';
  function draw() {
    const list = grouped(), isOpen = (g) => open.has(g.key) || !!find;
    const key = JSON.stringify([mode, editable, list.map((g) => [g.key, g.name, isOpen(g), isOpen(g) ? g.ids : g.ids.length])]);
    if (key !== drawn) {
      drawn = key;
      const focus = document.activeElement?.closest?.('#materials .mat-groups') ? document.activeElement : null;
      moving = true;
      let part = null;
      el.groups.replaceChildren(...list.flatMap((g) => {
        let e = groups.get(g.key);
        if (!e) {
          e = { };
          e.el = h('section', { class: 'mg' }, e.head = h('button', { class: 'mg-head', onclick: () => { if (open.has(g.key)) open.delete(g.key); else open.add(g.key); draw(); } },
            e.name = h('span', { class: 'mg-name' }), e.cost = h('b'), h('span', { class: 'mg-track' }, e.bar = h('span', { class: 'mg-bar' })), e.share = h('span', { class: 'mg-share' })), e.body = h('div', { class: 'mg-body' }));
          groups.set(g.key, e);
        }
        const on = isOpen(g);
        e.name.textContent = g.name; e.head.setAttribute('aria-expanded', on); e.body.hidden = !on;
        e.body.replaceChildren(...(on ? [...g.ids.map((id) => (rows.get(id) ?? makeRow(id)).el), ...(mode === 'part' && editable ? [h('button', { class: 'mat-add', onclick: () => addLine(g.key) }, 'Add an item')] : [])] : []));
        const p = mode === 'part' && parts.get(partOf.get(g.key)), head = p && p !== part ? [p.el] : [];
        part = p;
        return [...head, e.el];
      }));
      if (!list.length) el.groups.append(h('p', { class: 'hint' }, 'Nothing matches that.'));
      moving = false;
      if (focus?.isConnected) focus.focus({ preventScroll: true });
    }
    const totals = list.map((g) => g.ids.reduce((t, id) => t + cost(line(id)), 0)), top = Math.max(1, ...totals);
    const all = sum(ids().reduce((t, id) => t + cost(line(id)), 0), rates());
    for (const p of parts.values()) {
      const m = ids().map(line).filter((l) => partOf.get(l.sec) === p.id).reduce((t, l) => t + cost(l), 0), t = sum(m, rates());
      p.cost.textContent = usd(t.total);
      p.sub.textContent = `${usd(m)} of materials, plus tax and contingency`;
    }
    list.forEach((g, i) => {
      const e = groups.get(g.key), share = all.materials ? totals[i] / all.materials : 0;
      e.cost.textContent = usd(totals[i]);
      e.bar.style.width = `${(totals[i] / top) * 100}%`;
      e.share.textContent = `${share > 0 && share < 0.01 ? '<1' : Math.round(share * 100)}%`;
      e.head.title = `${g.name}: ${usd(totals[i])}, ${e.share.textContent} of the materials, ${g.ids.length} line${g.ids.length === 1 ? '' : 's'}`;
      if (isOpen(g)) g.ids.forEach(patch);
    });
    el.total.textContent = usd(all.total);
    el.range.textContent = `likely ${usd(all.total * (1 - EST.low))} to ${usd(all.total * (1 + EST.high))}`;
    const d = Math.round(all.total) - Math.round(ORIGINAL), n = changes.size, none = ids().map(line).filter((l) => !l.off && !l.price).length;
    el.diff.textContent = [n ? `${n} change${n === 1 ? '' : 's'}, ${d ? `${usd(Math.abs(d))} ${d > 0 ? 'more' : 'less'} than the original ${usd(ORIGINAL)}` : 'same total as the original'}.` : 'Original estimate, nothing changed yet.', none ? `${none} line${none === 1 ? ' has' : 's have'} no price yet.` : ''].filter(Boolean).join(' ');
    el.sumM.textContent = usd(all.materials); el.sumT.textContent = usd(all.tax); el.sumC.textContent = usd(all.cont);
    for (const k of ['tax', 'contingency']) { if (el[k] !== document.activeElement) el[k].value = plain(rates()[k] * 100); el[k].disabled = !editable; }
    el.undo.disabled = !editable || !undo.length; el.reset.disabled = !editable || !changes.size;
  }

  // ---------- editing: a draft while typing (the totals follow), saved when the field is left ----------
  const same = (id, k, v) => (base.get(id)?.[k] ?? undefined) === v;
  function tidy(id, c) { // drop what equals the original
    const o = { ...c };
    if (!o.off) delete o.off;
    if (id !== RATES && base.has(id)) for (const k of Object.keys(FIELDS)) if (k in o && same(id, k, o[k])) delete o[k];
    if (id === RATES) for (const k of ['tax', 'contingency']) if (o[k] === EST[k]) delete o[k];
    return Object.keys(o).length ? o : null;
  }
  function draft(id, k, raw) {
    if (moving) return;
    const v = FIELDS[k](raw), c = { ...(drafts.get(id) ?? changes.get(id)) };
    if (v === null || (k === 'name' && !v)) { const old = changes.get(id); if (old && k in old) c[k] = old[k]; else delete c[k]; } else c[k] = v;
    drafts.set(id, c);
    draw();
  }
  const done = (id) => { if (!moving && drafts.has(id)) commit([[id, tidy(id, drafts.get(id))]]); };
  function endDraft(id) { if (!moving && drafts.delete(id)) draw(); } // (left without a change; "change" comes before "blur")
  const set = (id, more) => commit([[id, tidy(id, { ...changes.get(id), ...more })]]);
  function rateDraft(k) { const v = num(el[k].value); drafts.set(RATES, { ...changes.get(RATES), ...(v !== null && v <= 100 ? { [k]: v / 100 } : {}) }); draw(); }
  function rateDone(k) { const d = drafts.get(RATES); if (d) commit([[RATES, tidy(RATES, d)]]); }
  function commit(list, record = true) {
    if (!editable) return;
    const was = list.map(([id]) => [id, changes.get(id) ?? null]).filter(([, v], i) => JSON.stringify(v) !== JSON.stringify(list[i][1]));
    for (const [id, v] of list) { drafts.delete(id); if (v) changes.set(id, v); else changes.delete(id); }
    if (record && was.length) undo = [...undo.slice(-49), was];
    draw();
    onChange();
    for (const [id] of was) keep(id, changes.get(id) ?? null);
  }
  function undoLast() { const u = undo.pop(); if (u) commit(u, false); }
  let sure = 0;
  function resetAll() {
    if (!sure) { el.reset.textContent = 'Tap again to reset'; sure = setTimeout(() => { sure = 0; el.reset.textContent = 'Reset all'; }, 4000); return; }
    clearTimeout(sure); sure = 0; el.reset.textContent = 'Reset all';
    commit([...changes.keys()].map((id) => [id, null]));
  }
  function addLine(sec) {
    const id = `x-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    detail.add(id);
    commit([[id, { added: true, sec, at: Date.now() / 1e6, name: 'New item', qty: 1, unit: 'each', price: 0 }]]);
    rows.get(id)?.name.focus(); rows.get(id)?.name.select();
  }

  // ---------- saving ----------
  const say = (t) => { el.state.textContent = t; };
  let write = null, server = {};
  const waiting = new Map(), busy = new Set();
  const take = (all) => { // what is stored, with this page's own unsaved changes on top
    server = all;
    changes.clear();
    for (const [id, d] of Object.entries(all)) { const c = clean(id, d); if (c) changes.set(id, c); }
    for (const [id, v] of waiting) if (v) changes.set(id, v); else changes.delete(id);
    draw(); onChange();
  };
  async function keep(id, v) {
    if (store) { say(store.save(id, v) ? 'Saved in this browser.' : 'This browser is not keeping changes. Download the list to keep them.'); return; }
    waiting.set(id, v);
    if (busy.has(id)) return;
    busy.add(id); say('Saving…');
    let tries = 0;
    while (waiting.has(id)) {
      const w = waiting.get(id);
      try {
        await write(id, w);
        if (waiting.get(id) === w) waiting.delete(id);
        tries = 0;
      } catch (e) {
        if (e?.code === 'invalid_argument') { // this person may look, not change
          waiting.clear(); editable = false; busy.delete(id); take(server); undo = [];
          say('You can look at this list but not change it.');
          return;
        }
        if (['revoked', 'not_granted', 'quota_exceeded', 'capability_disabled', 'capability_removed'].includes(e?.code) || tries >= 5) { busy.delete(id); say('Could not save. Download the list to keep your changes, then reload the page.'); return; }
        say('Not saved yet, trying again…');
        await new Promise((r) => setTimeout(r, 1500 * 2 ** tries++ + Math.random() * 500));
      }
    }
    busy.delete(id);
    if (!busy.size) say('Saved.');
  }
  let started = false;
  async function start() {
    if (started) return;
    started = true;
    const here = (note) => { store = localStore((all) => { editable = true; take(all); }); say(note); };
    if (!window.claude?.use) return here('Changes are kept in this browser.');
    say('Loading saved changes…');
    const slow = setTimeout(() => say('Saved changes can’t be reached yet. This may be out of date.'), 10000);
    const db = await window.claude.use('db').catch(() => null);
    if (!db) { clearTimeout(slow); return here('Changes are kept in this browser only.'); }
    const col = db.collection(`materials/${EST.key}/changes`);
    const may = await window.claude.use('user').then((u) => u?.can('data.write')).catch(() => null);
    write = (id, v) => (v ? col.doc(id).set(v) : col.doc(id).delete());
    let ready = false;
    col.onSnapshot((s) => {
      if (!s.metadata.fromCache && !ready) {
        ready = true; clearTimeout(slow);
        editable = may !== false;
        say(editable ? 'Changes save by themselves.' : 'You can look at this list but not change it.');
      }
      take(Object.fromEntries(s.docs.map((d) => [d.id, d.data()])));
    }, () => { clearTimeout(slow); editable = false; draw(); say('Saved changes can’t be reached. Reload the page to try again.'); });
  }

  // ---------- a file for Excel ----------
  async function download() {
    const cell = (v) => { let s = String(v ?? ''); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
    const r = rates(), all = sum(ids().reduce((t, id) => t + cost(line(id)), 0), r);
    const staged = parts.size > 0, stage = (sec) => (staged ? [parts.get(partOf.get(sec))?.name ?? ''] : []), pad = staged ? [''] : [];
    const out = [[...(staged ? ['Stage'] : []), 'Part of the house', 'Item', 'Brand', 'Product', 'Quantity', 'Unit', 'Unit price', 'Cost', 'Counted', 'Notes']];
    for (const [sec, name] of SECTIONS) for (const id of ids()) { const l = line(id); if (l.sec === sec) out.push([...stage(sec), name, l.name, l.brand, l.product, l.qty, l.unit, l.price, +cost(l).toFixed(2), l.off ? 'No' : 'Yes', l.note]); }
    for (const [n, v] of [['Materials', all.materials], [`Sales tax, ${plain(r.tax * 100)}%`, all.tax], [`Contingency, ${plain(r.contingency * 100)}%`, all.cont], ['Estimated total', all.total], ...[...parts.values()].map((p) => [`${p.name}, tax and contingency in`, sum(ids().map(line).filter((l) => partOf.get(l.sec) === p.id).reduce((t, l) => t + cost(l), 0), r).total])]) out.push([...pad, n, '', '', '', '', '', '', +v.toFixed(2), '', '']);
    const data = `\ufeff${out.map((x) => x.map(cell).join(',')).join('\r\n')}\r\n`, filename = EST.file ?? 'version-9-materials.csv';
    const say2 = (t) => { el.csv.textContent = t; setTimeout(() => { el.csv.textContent = 'Download for Excel'; }, 2500); };
    if (window.claude?.use) {
      const d = await window.claude.use('downloads').catch(() => null);
      if (!d) return say2('Not available here');
      try { await d.save({ filename, data }); } catch { say2('Not downloaded'); }
      return undefined;
    }
    const a = h('a', { href: URL.createObjectURL(new Blob([data], { type: 'text/csv' })), download: filename });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return undefined;
  }

  draw();
  return {
    show(on) { // (only the list in use is on the page: they share their ids)
      panel.hidden = !on;
      if (!on) panel.remove(); else { if (!panel.isConnected) document.body.append(panel); start(); }
    },
    start,
    // the list's line for something in the model (a window's mark on the plan), for the details panel
    lineFor(mark) {
      const id = [...base.values()].find((i) => i.marks.includes(mark))?.id;
      if (!id) return null;
      const l = line(id);
      return { name: [l.brand, l.product].filter(Boolean).join(' ') || l.name, 'In the list': l.name, Price: l.off ? 'Left out of the list' : l.price ? `$${plain(l.price)} per ${l.unit === 'each' ? 'unit' : l.unit}` : 'Not priced yet' };
    },
  };
}
