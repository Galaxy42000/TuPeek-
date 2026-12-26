import SITE from './siteMap.js';

// Inches, plan directions, as in building.js.

// The landscape plan for the site, shared by versions 7, 8 and 9 (the Surroundings
// checkbox; on when they open). With porch: false (versions 7 and 8, which have no front
// porch) the front beds sit against the south wall between the doors, with a bluestone walk
// from the parking spur along the front and a step to each door.
// Site layout (⚠ to be fitted to the survey): Delps Road to the south; the gravel drive
// up the west side of the house, round the north side past the north door, and curving
// round behind the house to the existing garage about 100′ north and 100′ east of the
// house's north-east corner; the well head 30′ north of the house, inside the drive's curve; Blue
// Mountain beyond to the north. The idea:
// keep the mature hardwoods but clear them 25′+ from the house (falling limbs, roof leaves,
// damp), mow a modest lawn clearing, and plant native, deer-resistant, shade-tolerant
// beds along the foundation, with stone paths and a fire-pit patio on the east side.
// the garage: its south (door) face at GZ1, west side at GX0
const GX0 = 1850, GZ1 = -1444;
// the drive, 10′ wide, as a curve: from the road straight up the west side of the house,
// round the north-west corner, along the north side past the north door, then sweeping
// round behind the house to the garage doors
const DRIVE = (() => {
  // (a wide arc round the north-west corner, its centre line about 43′ off the north wall, clear of the well head)
  const pts = [[-200, 1500], [-200, 100]];
  for (let i = 1; i <= 14; i++) { const a = Math.PI + (i / 14) * (Math.PI / 2); pts.push([300 + 500 * Math.cos(a), 100 + 620 * Math.sin(a)]); }
  const [P0, P1, P2, P3] = [[300, -520], [1100, -520], [GX0 + 138, -720], [GX0 + 138, GZ1 + 140]];
  for (let i = 1; i <= 24; i++) {
    const t = i / 24, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    pts.push([0, 1].map((c) => k[0] * P0[c] + k[1] * P1[c] + k[2] * P2[c] + k[3] * P3[c]));
  }
  // offset the centre line 5′ each side
  const side = (s) => pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    return [p[0] - (dz / l) * 60 * s, p[1] + (dx / l) * 60 * s];
  });
  return [...side(1), ...side(-1).reverse()];
})();
export function siteLandscape({ porch = true, porchDepth = 72, trees = true, walkZ = 300, bank = null } = {}) { // (walkZ: the north edge of the front walk where there is no porch; bank: the raised ground round the house, a `grading` from grading.js: the parking spur, walks and rain garden move out to the foot of it)
  // the plantings and step along a porch were laid out for a 6′ porch: a shallower one
  // brings them in toward the house by the difference
  const rg = bank ? 110 : 0; // (the rain garden, at the foot of the bank)
  const pz = 72 - porchDepth, inP = (pts) => pts.map(([x, z]) => [x, z - pz]);
  return {
  show: true,
  center: [300, 150],
  radius: 3200, // (out past the garage)
  seed: 9,
  beds: [
    // leaf litter in patches at the edge of the woods
    ...[[-900, -300], [-700, 650], [200, -900], [1500, -700], [1250, 150], [-1000, 250], [1000, 900], [700, -1900], [-600, -1500], [2400, 400], [2500, -1300]].map(([x, z]) => ({ kind: 'needles', shape: [x, z, 380, 260, 0.1], feather: 200, wobble: 0.25 })),
    // gravel drive from the road up the east side to the garage, with a parking spur by the walk
    // gravel drive: from the road up the west side of the house (a parking spur by the
    // front), round the north side past the north door, then north-east to the garage
    { kind: 'gravel', shape: DRIVE, feather: 12 },
    { kind: 'gravel', shape: bank ? [[-140, 445], [-30, 445], [-30, 585], [-140, 585]] : [[-140, 250], [-30, 250], [-30, 390], [-140, 390]], feather: 10 }, // parking spur by the porch
    { kind: 'gravel', shape: [[GX0, GZ1], [GX0 + 276, GZ1], [GX0 + 276, GZ1 + 174], [GX0, GZ1 + 174]], feather: 12 }, // apron at the garage doors
    // bluestone: a step from the parking spur onto the west end of the porch, and from the
    // north door across the planting to the drive
    ...(bank ? [
      // from the steps in the west bank to the front of the house; a landing at the foot of the steps
      { kind: 'flagstone', shape: [[-150, (porch ? 280 : walkZ + 20) - 24], [-131, (porch ? 280 : walkZ + 20) - 24], [-131, (porch ? 280 : walkZ + 20) + 24], [-150, (porch ? 280 : walkZ + 20) + 24]], feather: 2 },
      ...(porch ? [{ kind: 'flagstone', shape: [[-56, 258], [12, 258], [12, 303], [-56, 303]], feather: 2 }]
        : [{ kind: 'flagstone', shape: [[-56, walkZ], [414, walkZ], [414, walkZ + 40], [-56, walkZ + 40]], feather: 2 },
          ...[115.25, 354.1].map((x) => ({ kind: 'flagstone', shape: [[x, 288], [x + 60, 288], [x + 60, walkZ + 2], [x, walkZ + 2]], feather: 2 }))]),
      // gravel in the cut in front of the crawl space door
      { kind: 'gravel', shape: [[bank.door[0], -6], [bank.door[1], -6], [bank.door[1], -170], [bank.door[0], -170]], feather: 2 },
    ] : porch ? [{ kind: 'flagstone', shape: [[-30, 262], [14, 262], [14, 306 - pz], [-30, 306 - pz]], feather: 3 }]
      // no porch: a bluestone walk from the parking spur along the front, with a step to each door
      : [{ kind: 'flagstone', shape: [[-30, walkZ], [410, walkZ], [410, walkZ + 40], [-30, walkZ + 40]], feather: 3 },
        ...[127, 366].map((x) => ({ kind: 'flagstone', shape: [[x, 244], [x + 36, 244], [x + 36, walkZ], [x, walkZ]], feather: 3 }))]),
    ...(bank ? [[[300, -42], [361, -42], [361, -78], [300, -78]], [[310, -153], [351, -153], [351, -466], [310, -466]]] : [[[312, -8], [352, -8], [352, -466], [312, -466]]]).map((shape) => ({ kind: 'flagstone', shape, feather: 3 })),
    // bluestone patio and fire pit on the east side (the old drive), and the path to it from the north door
    { kind: 'flagstone', shape: [790, 30, 140, 100, 0.15], feather: 6, wobble: 0.08 },
    { kind: 'flagstone', shape: bank ? [[348, -200], [730, -200], [730, -40], [700, -40], [700, -170], [348, -170]] : [[352, -112], [730, -112], [730, -40], [700, -40], [700, -82], [352, -82]], feather: 3 }, // (round the foot of the bank)
    // mulched planting beds round the foundation (none on the north side: lawn up to the wall)
    { kind: 'mulch', shape: [-34, 115, 26, 115, 0.85], feather: 8, wobble: 0.08 }, // west
    ...(porch ? [
      { kind: 'mulch', shape: [140, 338 - pz, 122, 22, 0.85], feather: 8, wobble: 0.08 }, // along the porch
      { kind: 'mulch', shape: [400, 338 - pz, 70, 22, 0.85], feather: 8, wobble: 0.08 },
    ] : [
      // along the south wall, between the doors
      { kind: 'mulch', shape: [65, 268, 52, 24, 0.85], feather: 6, wobble: 0.06 },
      { kind: 'mulch', shape: [265, 268, 92, 24, 0.85], feather: 6, wobble: 0.06 },
      { kind: 'mulch', shape: [440, 268, 30, 24, 0.85], feather: 6, wobble: 0.06 },
    ]),
    { kind: 'mulch', shape: [508, 120, 24, 95, 0.85], feather: 8, wobble: 0.08 }, // east, under the storefront
    // rain garden where the downspouts empty, south-east
    { kind: 'mulch', shape: [600 + rg, 330 + rg, 80, 55, 0.3], feather: 14, wobble: 0.15 },
  ],
  trees: !trees ? [] : [
    // thinned to a third: the existing oak, maple and white pine, and a new dogwood
    { kind: 'broadleaf', x: -380, z: 520, height: 900, spread: 620, notes: 'Existing oak, front left (as in the photo), beside the drive.' },
    { kind: 'broadleaf', x: 160, z: -640, height: 820, spread: 560, color: '#466d2e', notes: 'Existing maple, north of the drive.' },
    { kind: 'pine', x: 1180, z: -60, height: 900, notes: 'Existing white pine.' },
    { kind: 'broadleaf', x: 720, z: 215, height: 220, spread: 230, color: '#577f3a', trunk: 4, notes: 'Flowering dogwood (new), by the patio.' },
  ],
  // the woods all round, thinned to a third, leaving the drive and road open
  // (gaps: the drive to the road, and the drive and clearing to the garage)
  woods: !trees ? null : { count: 57, r0: 1150, r1: 3000, spacing: 260, pines: 0.25, seed: 19, gaps: [[100, 125], [280, 330]] },
  shrubs: [
    // west side: ferns and hostas
    { kind: 'fern', row: [[-30, 20], [-30, 220]], every: 32, size: 30 },
    { kind: 'hosta', row: [[-46, 40], [-46, 200]], every: 44, size: 30, skip: 0.2 },
    // along the porch: native perennials (purple coneflower, black-eyed Susan) and little bluestem
    ...(porch ? [
      { kind: 'flowers', row: inP([[30, 334], [250, 334]]), every: 30, color: '#b0569a', skip: 0.3 },
      { kind: 'flowers', row: inP([[45, 350], [245, 350]]), every: 34, color: '#e2b42c', skip: 0.3 },
      { kind: 'shrub', row: inP([[340, 340], [460, 340]]), every: 26, size: 20, height: 26, color: '#8c9a62' },
      { kind: 'flowers', row: inP([[350, 330], [450, 330]]), every: 32, color: '#b0569a', skip: 0.3 },
    ] : [
      { kind: 'flowers', row: [[25, 262], [105, 262]], every: 28, color: '#b0569a' },
      { kind: 'flowers', row: [[185, 262], [345, 262]], every: 30, color: '#e2b42c', skip: 0.2 },
      { kind: 'shrub', row: [[200, 276], [330, 276]], every: 26, size: 20, height: 26, color: '#8c9a62', skip: 0.3 },
      { kind: 'flowers', row: [[425, 266], [455, 266]], every: 30, color: '#b0569a' },
    ]),
    // east, under the storefront: low junipers, kept below the sill
    { kind: 'shrub', row: [[505, 40], [505, 200]], every: 40, size: 40, height: 22, color: '#466e50' },
    // rain garden: ferns, blue flag iris, switchgrass
    { kind: 'flowers', x: 580 + rg, z: 310 + rg, color: '#5b6fc4', size: 26 }, { kind: 'flowers', x: 630 + rg, z: 350 + rg, color: '#5b6fc4', size: 22 },
    { kind: 'fern', x: 550 + rg, z: 360 + rg, size: 34 }, { kind: 'fern', x: 660 + rg, z: 300 + rg, size: 30 },
    { kind: 'shrub', x: 600 + rg, z: 370 + rg, size: 34, height: 40, color: '#7f9156' },
    // the woodland edge: native shrubs (spicebush, witch hazel)
    { kind: 'shrub', x: -520, z: 260, size: 90, height: 80 }, { kind: 'shrub', x: -460, z: -320, size: 80, height: 70 },
    { kind: 'shrub', x: 1000, z: -760, size: 90, height: 80 }, { kind: 'shrub', x: 1740, z: -1300, size: 90, height: 80 }, { kind: 'shrub', x: 2280, z: -1560, size: 80, height: 70 }, { kind: 'shrub', x: 300, z: -760, size: 90, height: 80 },
  ],
  fences: [
    // split-rail along the road, either side of the drive
    { from: [-900, 1320], to: [-310, 1320], span: 120 },
    { from: [-90, 1320], to: [1500, 1320], span: 120 },
  ],
  firepits: [{ x: 790, z: 30, radius: 24, chairs: 4, chairColor: '#2f4a3a' }],
  wells: [{ x: SITE.well.east * 12, z: -SITE.well.north * 12 }],
  buildings: [
    // the existing two-car garage, about 100′ north and 100′ east of the house's north-east
    // corner, its door facing south to the end of the drive
    { x0: GX0, x1: GX0 + 276, z0: GZ1 - 276, z1: GZ1, height: 96, ridge: 'z', pitch: 8 / 12, color: '#ecebe6', roof: '#463e37',
      doors: [{ x: GX0 + 138, z: GZ1 + 1, width: 192, height: 84, depth: 2 }] },
  ],
  notes: 'Landscape concept for 3088 Delps Road. ⚠ Positions are assumed: fit to the survey (road, garage, well, septic, slopes).',
};
}


