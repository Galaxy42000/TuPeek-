import building from './building.js';

// Views in the room menu. Every room listed in building.js gets its own entry
// (the whole-building model, cut down to that room) unless it has menu: false.
// A room modeled in detail on its own (like TuPeek's kitchen) gets a line here too:
//   { id: 'kitchen', name: 'Kitchen', load: () => import('./kitchen.js') },
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const loadBuilding = () => import('./building.js');

export const ROOMS = [
  { id: 'building', name: 'Whole building', load: loadBuilding },
  ...building.rooms.filter((r) => r.menu !== false).map((r) => ({ id: slug(r.name), name: r.name, load: loadBuilding, focus: r.name })),
];
