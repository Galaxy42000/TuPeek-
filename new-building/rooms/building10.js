import v8 from './building8.js';
import { siteLandscape } from './landscape.js';
import { raiseFloor } from './crawl9.js';
import { heat9 } from './heat9.js';
import { insulateRoof } from './roofFoam.js';
import { flight } from './crawlShared.js';
import { wrapOutside, insulationView, OUT_SIDING, OUT_STONE as OUT } from './exteriorFoam.js';

// ============================================================================
//  3088 DELPS — VERSION 10. Version 8 (the split-gable roof with the clerestory, on
//  version 7's Pacific Northwest exterior and version 6's plans), with the upstairs porch
//  at the west end split in two along the middle:
//  • the south half stays a screened porch, closed off from the north half by a screened
//    wall with a screen door; the glass door from the hall still opens into it;
//  • the north half becomes an open porch under the roof, with modern black steel railings
//    (posts, a flat top rail and horizontal bars) along its open north and west sides;
//  • the first floor raised 37″ over the existing slab on a post-and-beam floor, for a crawl
//    space 30″ clear with every drain in it (rooms/crawl9.js, shared with version 9), with a
//    stoop, railings and steps at each outside door.
//  Inches, plan directions, as in building.js.
// ============================================================================

const v10 = structuredClone(v8);
v10.id = 'building-v10';
v10.name = '3088 Delps · Version 10';
v10.versionLabel = 'Version 10<br><small>half screened, half open porch</small>';

const D = 240.5, EXTU = 6.5, PX = 150, U = v10.upper, UH = U.height;
insulateRoof(v10);
const ZD = 120; // the dividing wall's north face, under the ridge line
const screens = (L, from = 0, to = L) => { // screen bays between posts, `from`–`to` along the wall
  const post = 5.5, n = Math.max(1, Math.round((to - from - post) / 50)), bay = (to - from - (n + 1) * post) / n;
  return Array.from({ length: n }, (_, i) => ({ type: 'screen', at: from + post + i * (bay + post), width: bay, bottom: 36, height: UH - 36 - 6, materials: ['screen'] }));
};
const screened = (w, ops) => ({ ...w, exterior: true, bothOut: true, materials: ['porchWall'], notes: 'Screened: a 36″ wall (the guard) with insect screen above it, between posts.', openings: ops.map((o, i) => ({ id: `${w.id} ${o.type === 'screen' ? 'screen' : 'door'} ${i + 1}`, ...o })) });

U.walls = [
  ...U.walls.filter((w) => !['Patio north side', 'Patio west side'].includes(w.id)),
  // the screened (south) half: its west side, and the dividing wall with the screen door
  screened({ id: 'Patio west side', inside: 'east', x0: 0, z0: ZD, x1: EXTU, z1: D - EXTU }, screens(D - EXTU - ZD)),
  screened({ id: 'Porch divider', inside: 'south', x0: EXTU, z0: ZD, x1: PX, z1: ZD + EXTU }, [
    ...screens(PX - EXTU, 0, 102),
    { type: 'door', door: 'swing', hinge: 'east', swing: 'out', lites: 1, at: 102, width: 36, height: 84, color: '#1d1f1e', materials: ['screen'],
      notes: 'Screen door between the screened porch and the open porch, swinging out onto the open porch.' },
  ]),
];
// modern railings round the open (north) half, 42″ high
U.guards = [
  ...U.guards,
  { id: 'Porch railing (north)', style: 'rail', from: [2, 2.5], to: [PX, 2.5], height: 42, notes: 'Modern railing: black steel posts, flat top rail and horizontal bars 3½″ apart, 42″ high.' },
  { id: 'Porch railing (west)', style: 'rail', from: [2.5, 2], to: [2.5, ZD], height: 42, notes: 'Modern railing: black steel posts, flat top rail and horizontal bars 3½″ apart, 42″ high.' },
];
// no timber brackets over the open porch at the west gable: there is no wall under them
v10.roof.noBrackets = [{ end: 'west', from: 0, to: ZD + EXTU }];

// the open porch: a pergola. The north slope of the roof stops at the porch's east edge, so
// the porch is open to the sky between black aluminium rafters (2×8 profiles at 16″), which
// carry on the roof's slope from the clerestory wall out to the eave line, on a black aluminium
// beam along the open north edge (2′ past the corner post to the west) and the corner post. The screened half keeps its
// roof and cedar ceiling.
v10.roof.open = [{ side: 'north', to: PX }];
U.roofCeilings = U.roofCeilings.map((c) => (c.id === 'Patio ceiling' ? { ...c, z0: ZD + EXTU, notes: 'Over the screened porch: tongue-and-groove cedar boards following the roof.' } : c));
U.exposedRafters = [{
  // (out to the roof's eave overhang, 4′-0″ past the north wall line)
  // (from the porch's west edge: none past it, with nothing under their inner ends)
  id: 'Pergola', material: 'aluminium', x0: 0, x1: PX - 2, z0: -(v10.roof.overhangNorth ?? v10.roof.overhang), z1: ZD, spacing: 16, width: 2, depth: 7.25, top: 1,
  // one beam along the open north edge, on the corner post, running 2′ past it to the west
  beams: [{ from: [-20, 4], to: [PX, 4], width: 4, depth: 9 }],
  posts: [{ x: 4, z: 4, size: 6 }],
  materials: ['pergola'],
  notes: 'Pergola over the open porch, open to the sky: black powder-coated aluminium rafters (2×8 profiles, 16″ on centre) on an aluminium beam along the open north edge, running 2′ past a 6×6 corner post to the west. ⚠ Footing for the post through the deck, and the connections, to be engineered.',
}];

// the first floor's charcoal siding carried up the second floor walls to the window sills
// (2′-0″ above the second floor), the cedar siding above
v10.upper.palette = { ...(v10.upper.palette || {}), upperBand: { height: 24 } };

// the two halves as rooms
const patio = U.rooms.find((r) => r.name === 'Screened patio');
U.rooms = [
  ...U.rooms.filter((r) => r !== patio),
  { ...patio, name: 'Screened porch', z0: ZD + EXTU, labelAt: undefined, views: { eye: { pos: [140, 62, 225], target: [10, 40, 140] } },
    notes: 'The south half of the porch: covered by the roof and enclosed with insect screens above 36″ walls; the glass door from the hall, and a screen door out to the open porch.' },
  { ...patio, name: 'Open porch', x0: 3, z0: 3, z1: ZD, labelAt: undefined, lights: [], views: { eye: { pos: [140, 62, 110], target: [10, 40, 10] } },
    notes: 'The north half of the porch: open to the sky under a black aluminium pergola, with modern black steel railings on the north and west sides. ⚠ Exposed to rain and snow: porcelain pavers on pedestals over a waterproof deck that drains, rated for freeze-thaw.' },
];
U.fixtures = U.fixtures.map((f) => (f.id === 'Lounge chair' ? { ...f, z: 140 } : f));

// the first floor raised over the crawl space. The roof over the vents is the high south
// slope. The stone base keeps its height above the ground, which now brings its cap to just
// under the door sills: it covers the crawl space.
raiseFloor(v10, { veneer: OUT, roofAt: (z) => v10.roof.plate + v10.roof.pitch * Math.min(z, D - z) + (z > D / 2 ? v10.roof.split.step : 0),
  roofVent: '⚠ Keep the clerestory windows within 10′ of it fixed shut (a vent may not end that close to a window that opens).' });
v10.palette.wainscot = { ...v10.palette.wainscot, height: v10.palette.wainscot.height - 37, depth: 2 };
// rigid insulation outside the block, behind the siding and the stone base
wrapOutside(v10, { high: OUT_SIDING, low: OUT });
v10.insulationView = insulationView({ coat: 38, foam1: 86, foam2: 146, strips: 190, cross: 268, board: 268, face: 356 }, [104, 308], { coat: 122, foam1: 142, foam2: 164, strips: 186, cross: 246, board: 246, face: 276 });
v10.surfaces = { ...v10.surfaces, masonry: ['cmuCladFoam'] };
const PF = -7, G = v10.grade;
const DOORS = [['South-west stoop', 145.25, 1, 48], ['South-east stoop', 384.1, 1, 48], ['North stoop', 330.5, -1, 48]]; // D3, D4, D1
v10.stoneSteps = [...(v10.stoneSteps || [])]; v10.handrails = []; v10.guards = [];
for (const [id, x, s, depth] of DOORS) {
  const wall = s > 0 ? D + OUT : -OUT, edge = (s > 0 ? D : 0) + s * depth;
  const f = flight({ id, at: [x, edge], dir: [0, s], width: 60, top: PF, grade: G, n: 5 });
  v10.stoneSteps.push({ id, type: 'Stoop', material: 'deck', materials: ['raisedPorch'], box: [x - 30, Math.min(wall, edge), x + 30, Math.max(wall, edge)], top: PF, notes: '5′-0″ × 3′-6″ under the awning, 7″ below the door sill, five 6¾″ risers down to the ground. ⚠ Assumed ground level.' }, ...f.steps);
  v10.handrails.push(...f.rails);
  for (const q of [-28, 28]) v10.guards.push({ id: `${id} railing (${q < 0 ? 'west' : 'east'})`, style: 'rail', base: PF, height: 36, from: [x + q, Math.min(wall + s * 2, edge)], to: [x + q, Math.max(wall + s * 2, edge)],
    notes: 'Black steel railing to match the porch upstairs, 36″ high: the stoop is more than 30″ above the ground.' });
}
v10.environment = siteLandscape({ porch: false, walkZ: 336, tanks: true }); // (the front walk moved out past the steps)

// heating, cooling and hot water
heat9(v10, { veneer: OUT, coverColor: '#2b2d2e' });

export default v10;
