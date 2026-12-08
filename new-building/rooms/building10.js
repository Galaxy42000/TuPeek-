import v8 from './building8.js';

// ============================================================================
//  3088 DELPS — VERSION 10. Version 8 (the split-gable roof with the clerestory, on
//  version 7's Pacific Northwest exterior and version 6's plans), with the upstairs porch
//  at the west end split in two along the middle:
//  • the south half stays a screened porch, closed off from the north half by a screened
//    wall with a screen door; the glass door from the hall still opens into it;
//  • the north half becomes an open porch under the roof, with modern black steel railings
//    (posts, a flat top rail and horizontal bars) along its open north and west sides.
//  Inches, plan directions, as in building.js.
// ============================================================================

const v10 = structuredClone(v8);
v10.id = 'building-v10';
v10.name = '3088 Delps · Version 10';
v10.versionLabel = 'Version 10<br><small>half screened, half open porch</small>';

const D = 240.5, EXTU = 6.5, PX = 150, U = v10.upper, UH = U.height;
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

// the open porch: an open-rafter ceiling, no boards. The cedar underside of the roof shows
// between exposed timber rafters (4×10 at 24″), carried along the open north and west
// edges on 6×10 beams and an 8×8 corner post; the screened half keeps its cedar ceiling.
U.roofCeilings = U.roofCeilings.map((c) => (c.id === 'Patio ceiling' ? { ...c, z0: ZD + EXTU, notes: 'Over the screened porch: tongue-and-groove cedar boards following the roof.' } : c));
U.exposedRafters = [{
  id: 'Open-rafter ceiling', x0: 0, x1: PX, z0: -18, z1: ZD, spacing: 24, width: 3.5, depth: 9.25,
  beams: [{ from: [4, 4], to: [PX, 4], width: 5.5, depth: 9.25 }, { from: [4, 4], to: [4, ZD], width: 5.5, depth: 9.25 }],
  posts: [{ x: 4.5, z: 4.5, size: 7.5 }],
  materials: ['openRafters'],
  notes: 'Open-rafter ceiling over the open porch: 4×10 Douglas fir rafters at 24″ under the cedar roof decking, on 6×10 beams along the open north and west edges and an 8×8 corner post. ⚠ To be engineered.',
}];

// the two halves as rooms
const patio = U.rooms.find((r) => r.name === 'Screened patio');
U.rooms = [
  ...U.rooms.filter((r) => r !== patio),
  { ...patio, name: 'Screened porch', z0: ZD + EXTU, labelAt: undefined, views: { eye: { pos: [140, 62, 225], target: [10, 40, 140] } },
    notes: 'The south half of the porch: covered by the roof and enclosed with insect screens above 36″ walls; the glass door from the hall, and a screen door out to the open porch.' },
  { ...patio, name: 'Open porch', x0: 3, z0: 3, z1: ZD, labelAt: undefined, lights: [], views: { eye: { pos: [140, 62, 110], target: [10, 40, 10] } },
    notes: 'The north half of the porch: open to the air under the roof, with modern black steel railings on the north and west sides. ⚠ Porcelain pavers on a waterproof deck, sloped to drain.' },
];
U.fixtures = U.fixtures.map((f) => (f.id === 'Lounge chair' ? { ...f, z: 140 } : f));

export default v10;
