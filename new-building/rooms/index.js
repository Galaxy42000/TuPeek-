import v1 from './building.js';
import v2 from './building2.js';
import v4 from './building4.js';
import v5 from './building5.js';
import v6 from './building6.js';
import v7 from './building7.js';
import v8 from './building8.js';
import v9 from './building9.js';
import v10 from './building10.js';
import v11 from './building11.js';
import v12 from './building12.js';
import { livingArea } from './area.js';

// Views in the room menu: all versions side by side, then each version on its own:
// the whole building, each floor and every room (unless it has menu: false).
// A room modeled in detail on its own (like TuPeek's kitchen) gets a line here too:
//   { id: 'kitchen', name: 'Kitchen', load: () => import('./kitchen.js') },
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const version = (n, cfg, load) => {
  const p = `V${n} · `, id = (s) => `v${n}-${s}`;
  return [
    { id: id('building'), name: `${p}Whole building`, load, group: `Version ${n}`, area: livingArea(cfg) },
    ...(cfg.crawl ? [{ id: id('crawl-space'), name: `${p}Crawl space and drains`, load, focus: 'level:0', group: `Version ${n}` }] : []),
    ...(cfg.slabWork ? [{ id: id('under-slab-plumbing'), name: `${p}Under-slab plumbing`, load, focus: 'level:0', group: `Version ${n}` }] : []),
    ...(cfg.hvac ? [{ id: id('heating'), name: `${p}Heating and cooling`, load, focus: 'hvac', group: `Version ${n}` }] : []),
    ...(cfg.supportView ? [{ id: id('air-handler-supports'), name: `${p}Air handler supports`, load, focus: 'hvac:supports', group: `Version ${n}` }] : []),
    ...(cfg.insulationView ? [{ id: id('insulation'), name: `${p}Insulation`, load, focus: 'insulation', group: `Version ${n}` }] : []),
    ...(cfg.insulationView?.peel ? [{ id: id('exterior-insulation-layers'), name: `${p}Exterior insulation, layer by layer`, load, focus: 'insulation:detail', group: `Version ${n}` }] : []),
    ...(cfg.upper ? [
      { id: id('first-floor'), name: `${p}First floor`, load, focus: 'level:1', group: `Version ${n}` },
      { id: id('second-floor'), name: `${p}Second floor`, load, focus: 'level:2', group: `Version ${n}` },
    ] : []),
    ...[...cfg.rooms, ...(cfg.upper?.rooms || [])].filter((r) => r.menu !== false)
      .map((r) => ({ id: id(slug(r.name)), name: `${p}${r.name}`, load, focus: r.name, group: `Version ${n}` })),
  ];
};

export const ROOMS = [
  { id: 'building', name: 'All versions', load: () => import('./both.js') },
  ...version(1, v1, () => import('./building.js')),
  ...version(2, v2, () => import('./building2.js')),
  ...version(4, v4, () => import('./building4.js')),
  ...version(5, v5, () => import('./building5.js')),
  ...version(6, v6, () => import('./building6.js')),
  ...version(7, v7, () => import('./building7.js')),
  ...version(8, v8, () => import('./building8.js')),
  ...version(9, v9, () => import('./building9.js')),
  ...version(10, v10, () => import('./building10.js')),
  ...version(11, v11, () => import('./building11.js')),
  ...version(12, v12, () => import('./building12.js')),
];
