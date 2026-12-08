import v6 from './building6.js';

// ============================================================================
//  3088 DELPS — VERSION 9: designed for the site. The existing block cottage sits in
//  hardwood forest below a mountain ridge (Lehigh Valley, Pennsylvania): real snow, a lot
//  of falling leaves, damp shade and summer insects. Version 6's floor plans (the most
//  worked-out layout) under an exterior suited to that:
//  • a steeper 8-in-12 gable roof in dark bronze standing-seam metal, which sheds snow and
//    leaves, has no valleys to clog, and matches the simple gable of the garage behind;
//  • one dark, forest green-black board-and-batten skin over the whole house (furred out
//    over the block on the first floor), so it settles back into the trees, with black
//    windows and fascia;
//  • a 2′ fieldstone wainscot round the base to take splash and wet leaves at grade;
//  • 2′ overhangs with warm cedar soffits;
//  • a covered front porch the full length of the south side, 6′ deep on cedar posts over a
//    concrete slab, keeping snow off both entry doors; a sloped canopy over the north door;
//  • the screened patio upstairs (worth having in the woods) kept from version 6.
//  Inches, plan directions, as in building.js.
// ============================================================================

const v9 = structuredClone(v6);
v9.id = 'building-v9';
v9.name = '3088 Delps · Version 9';
v9.versionLabel = 'Version 9<br><small>Mountain modern · site design</small>';
v9.style = { ...v9.style, exterior: 'Mountain modern' };

const D = 240.5, EXTU = 6.5, PITCH = 8 / 12, ROOF_DEPTH = 13.5;
Object.assign(v9.palette, {
  siding: '#2e3832', // forest green-black board-and-batten
  cmuClad: '#2e3832', // the same over the block
  roofMetal: '#463e37', // dark bronze standing seam
  fascia: '#1d1f1e',
  soffit: '#b98654', // cedar
  roofUnder: '#b98654',
  wainscot: { height: 21, cap: 3, depth: 3, color: '#837a6e', capColor: '#8e877d' }, // fieldstone, 2′ from the ground
});
v9.surfaces = { ...v9.surfaces, siding: ['boardBatten'], masonry: ['cmuClad'] };

// steeper roof: the vaulted ceilings still meet the walls at 9′-0″ upstairs
const U = v9.upper;
U.roofDepth = ROOF_DEPTH; // 2×10 rafters measured straight down on the steeper slope
Object.assign(v9.roof, {
  pitch: PITCH,
  plate: U.floor + U.height + ROOF_DEPTH - PITCH * EXTU,
  overhang: 24, rake: 18, fascia: 8,
  notes: 'Gable roof, 8-in-12, dark bronze standing-seam metal: sheds snow and leaves, no valleys. 2′ eaves and 1′-6″ rakes with cedar soffits. ⚠ Snow load for the site to be confirmed; gutters with leaf guards.',
});
U.ceilingNotes = 'Vaulted: 9′-0″ at the north and south walls, rising with the 8-in-12 roof to about 15′-0″ under the ridge.';

// covered front porch along the south side, and a canopy over the north door
const awnings = v9.fixtures.filter((f) => f.kind === 'awning');
const south = awnings.find((f) => f.facing === 'south'), north = awnings.find((f) => f.facing === 'north');
Object.assign(south, {
  id: 'Front porch', type: 'Covered front porch', x: 12, width: 456, depth: 72, bottom: 100, thickness: 8, slope: 3 / 12,
  posts: true, postBase: -0.5, postSpacing: 108, postSize: 7.5, postColor: '#9a6f45', slats: '#b98654', materials: ['porchRoof'],
  notes: 'Covered porch the length of the south side, 6′-0″ deep, its roof sloped 3-in-12 to shed snow and leaves, on 8×8 cedar posts; cedar ceiling with LED downlights; concrete slab floor. Keeps both entry doors (D3 and D4) out of the weather. ⚠ Footings for the posts and the ledger on the block to be engineered.',
});
Object.assign(north, { slope: 3 / 12, bottom: 96, rodTop: 134, slats: '#b98654' });
v9.stoneSteps = [
  ...(v9.stoneSteps || []),
  { id: 'Porch slab', material: 'concrete', type: 'Concrete porch slab', box: [12, D, 468, D + 72], top: -0.5, materials: ['porchSlab'], notes: 'Under the front porch, sloped ⅛″ per foot away from the house.' },
];

// ---------- landscaping (the Surroundings checkbox; on when version 9 opens) ----------
// Site layout (⚠ to be fitted to the survey): Delps Road to the south; the gravel drive
// up the west side of the house, round the north side past the north door, and on to the
// existing garage about 200′ north and 100′ east of the house's north-east corner; Blue
// Mountain beyond to the north. The idea:
// keep the mature hardwoods but clear them 25′+ from the house (falling limbs, roof leaves,
// damp), mow a modest lawn clearing, and plant native, deer-resistant, shade-tolerant
// beds along the foundation, with stone paths and a fire-pit patio on the east side.
const P = (n, x, z, extra = {}) => ({ x, z, ...extra, id: n });
v9.environment = {
  show: true,
  center: [300, 150],
  radius: 3900, // (out past the garage)
  seed: 9,
  beds: [
    // leaf litter in patches at the edge of the woods
    ...[[-900, -300], [-700, 650], [200, -900], [1500, -700], [1250, 150], [-1000, 250], [1000, 900], [1300, -1700], [2700, -1800], [700, -2300], [2800, -3000], [1100, -3200], [-600, -1500], [2400, 400]].map(([x, z]) => ({ kind: 'needles', shape: [x, z, 380, 260, 0.1], feather: 200, wobble: 0.25 })),
    // gravel drive from the road up the east side to the garage, with a parking spur by the walk
    // gravel drive: from the road up the west side of the house (a parking spur by the
    // porch), round the north side past the north door, then north-east to the garage
    { kind: 'gravel', shape: [[-260, 1500], [-140, 1500], [-140, 390], [-30, 390], [-30, 250], [-140, 250], [-140, -180], [560, -180], [560, -300], [-200, -300], [-260, -240]], feather: 12 },
    { kind: 'gravel', shape: [[500, -300], [640, -180], [2050, -2560], [1930, -2640]], feather: 12 },
    { kind: 'gravel', shape: [[1850, -2644], [2126, -2644], [2126, -2470], [1850, -2470]], feather: 12 }, // apron at the garage doors
    // bluestone: a step from the parking spur onto the west end of the porch, and from the
    // north door across the planting to the drive
    { kind: 'flagstone', shape: [[-30, 262], [14, 262], [14, 306], [-30, 306]], feather: 3 },
    { kind: 'flagstone', shape: [[312, -40], [352, -40], [352, -182], [312, -182]], feather: 3 },
    // bluestone patio and fire pit on the east side (the old drive), and the path to it from the north door
    { kind: 'flagstone', shape: [790, 30, 140, 100, 0.15], feather: 6, wobble: 0.08 },
    { kind: 'flagstone', shape: [[352, -112], [730, -112], [730, -40], [700, -40], [700, -82], [352, -82]], feather: 3 },
    // mulched planting beds round the foundation
    { kind: 'mulch', shape: [150, -34, 155, 26, 0.85], feather: 8, wobble: 0.08 }, // north, west of the door
    { kind: 'mulch', shape: [430, -34, 48, 26, 0.85], feather: 8, wobble: 0.08 }, // north, east of the door
    { kind: 'mulch', shape: [-34, 115, 26, 115, 0.85], feather: 8, wobble: 0.08 }, // west
    { kind: 'mulch', shape: [140, 338, 122, 22, 0.85], feather: 8, wobble: 0.08 }, // along the porch
    { kind: 'mulch', shape: [400, 338, 70, 22, 0.85], feather: 8, wobble: 0.08 },
    { kind: 'mulch', shape: [508, 120, 24, 95, 0.85], feather: 8, wobble: 0.08 }, // east, under the storefront
    // rain garden where the downspouts empty, south-east
    { kind: 'mulch', shape: [600, 330, 80, 55, 0.3], feather: 14, wobble: 0.15 },
  ],
  trees: [
    // existing mature hardwoods, kept, all 25′ or more from the house
    { kind: 'broadleaf', x: -380, z: 520, height: 900, spread: 620, notes: 'Existing oak, front left (as in the photo), beside the drive.' },
    { kind: 'broadleaf', x: -420, z: -90, height: 1000, spread: 460, color: '#5a8236', notes: 'Existing tulip poplar.' },
    { kind: 'broadleaf', x: 120, z: -560, height: 820, spread: 560, color: '#466d2e', notes: 'Existing maple, behind the patio.' },
    { kind: 'broadleaf', x: 460, z: -640, height: 860, spread: 520 },
    { kind: 'broadleaf', x: -160, z: 900, height: 780, spread: 520, color: '#61883c' },
    // white pines east of the drive (as in the photo)
    { kind: 'pine', x: 1180, z: -60, height: 900 },
    { kind: 'pine', x: 1180, z: 260, height: 840 },
    { kind: 'pine', x: 1060, z: 560, height: 780 },
    // new native understory trees: flowering dogwood by the patio, serviceberry by the walk, redbud by the drive
    { kind: 'broadleaf', x: 720, z: 215, height: 220, spread: 230, color: '#577f3a', trunk: 4, notes: 'Flowering dogwood (new), by the patio.' },
    { kind: 'broadleaf', x: 580, z: 590, height: 260, spread: 210, color: '#5d8a3c', trunk: 4, notes: 'Serviceberry (new).' },
    { kind: 'broadleaf', x: 150, z: 560, height: 240, spread: 230, color: '#4f7f3a', trunk: 4, notes: 'Eastern redbud (new), in the front lawn.' },
  ],
  // the woods all round, leaving the drive and road open to the south
  // (gaps: the drive to the road, and the drive and clearing to the garage)
  woods: { count: 170, r0: 1150, r1: 3700, spacing: 200, pines: 0.25, seed: 19, gaps: [[100, 125], [292, 322]] },
  shrubs: [
    // north side (shade): rhododendron and mountain laurel, ferns between
    { kind: 'shrub', row: [[20, -38], [270, -38]], every: 62, size: 64, height: 58, color: '#2f5a33' },
    { kind: 'shrub', row: [[395, -38], [465, -38]], every: 60, size: 56, height: 50, color: '#3d6a38' },
    { kind: 'fern', row: [[40, -14], [280, -14]], every: 34, size: 30, skip: 0.2 },
    // west side: ferns and hostas
    { kind: 'fern', row: [[-30, 20], [-30, 220]], every: 32, size: 30 },
    { kind: 'hosta', row: [[-46, 40], [-46, 200]], every: 44, size: 30, skip: 0.2 },
    // along the porch: native perennials (purple coneflower, black-eyed Susan) and little bluestem
    { kind: 'flowers', row: [[30, 334], [250, 334]], every: 30, color: '#b0569a', skip: 0.3 },
    { kind: 'flowers', row: [[45, 350], [245, 350]], every: 34, color: '#e2b42c', skip: 0.3 },
    { kind: 'shrub', row: [[340, 340], [460, 340]], every: 26, size: 20, height: 26, color: '#8c9a62' },
    { kind: 'flowers', row: [[350, 330], [450, 330]], every: 32, color: '#b0569a', skip: 0.3 },
    // east, under the storefront: low junipers, kept below the sill
    { kind: 'shrub', row: [[505, 40], [505, 200]], every: 40, size: 40, height: 22, color: '#466e50' },
    // rain garden: ferns, blue flag iris, switchgrass
    { kind: 'flowers', x: 580, z: 310, color: '#5b6fc4', size: 26 }, { kind: 'flowers', x: 630, z: 350, color: '#5b6fc4', size: 22 },
    { kind: 'fern', x: 550, z: 360, size: 34 }, { kind: 'fern', x: 660, z: 300, size: 30 },
    { kind: 'shrub', x: 600, z: 370, size: 34, height: 40, color: '#7f9156' },
    // the woodland edge: native shrubs (spicebush, witch hazel)
    { kind: 'shrub', x: -520, z: 260, size: 90, height: 80 }, { kind: 'shrub', x: -460, z: -320, size: 80, height: 70 },
    { kind: 'shrub', x: 1050, z: -420, size: 90, height: 80 }, { kind: 'shrub', x: 1700, z: -2500, size: 90, height: 80 }, { kind: 'shrub', x: 2300, z: -2750, size: 80, height: 70 }, { kind: 'shrub', x: 300, z: -760, size: 90, height: 80 },
  ],
  fences: [
    // split-rail along the road, either side of the drive
    { from: [-900, 1320], to: [-310, 1320], span: 120 },
    { from: [-90, 1320], to: [1500, 1320], span: 120 },
  ],
  firepits: [{ x: 790, z: 30, radius: 24, chairs: 4, chairColor: '#2f4a3a' }],
  buildings: [
    // the existing two-car garage, about 200′ north and 100′ east of the house's north-east
    // corner, its door facing south to the end of the drive
    { x0: 1850, x1: 2126, z0: -2920, z1: -2644, height: 96, ridge: 'z', pitch: 8 / 12, color: '#ecebe6', roof: '#463e37',
      doors: [{ x: 1988, z: -2643, width: 192, height: 84, depth: 2 }] },
  ],
  notes: 'Landscape concept for 3088 Delps Road. ⚠ Positions are assumed: fit to the survey (road, garage, well, septic, slopes).',
};

export default v9;
