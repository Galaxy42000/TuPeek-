// Materials and finishes. Clicking something in the viewer lists the materials it is
// made of, with these attributes. `name` is the heading; every other entry is shown
// as "label: value", in the order written here, so add whatever attributes you like.
//
// How things get their materials (rooms/building.js):
//  • `surfaces` in the config sets defaults by kind of surface: floor, tileFloor,
//    walls, masonry, ceiling, windows, doors, cabinets, counter, backsplash, siding,
//    stone, roof.
//  • Any single element (a wall, room, door, window, fixture…) can list its own
//    `materials: ['key', …]`, which replaces the default. An entry can also be an
//    object written out in place, in the same format as below.
//
// ⚠ Finishes for the building aren't chosen yet: most of these are placeholders.
export default {
  cmuWall: { name: 'Concrete block wall', Material: 'Concrete masonry units (CMU), 8 × 8 × 16 nominal (7⅝ × 7⅝ × 15⅝ actual), ⅜″ mortar joints, running bond', Inside: '⚠ Assumed painted', Outside: '⚠ Assumed bare grey block' },
  cmuBlock: { name: 'Concrete block', Size: '8 × 8 × 16 nominal', Note: '⚠ Grout, reinforcing, bond beams and lintels not designed' },
  concreteSlab: { name: 'Floor', Material: 'Concrete slab on grade', Note: '⚠ Thickness and finish not known' },
  fireplace: { name: 'Fireplace (existing)', Material: 'Large natural river stone laid in mortar', Firebox: '⚠ Assumed firebrick', Hearth: '⚠ Assumed a flat stone hearth', Note: '⚠ Firebox, hearth and chimney sizes not surveyed yet' },
  ceilingTbd: { name: 'Ceiling', Note: '⚠ Not on the plan: drawn as a flat ceiling at the top of the walls' },
  windowTbd: { name: 'Window', Frame: '⚠ Assumed aluminium', Note: '⚠ Make, model and height not chosen yet' },
  storefront: { name: 'Storefront', Frame: '⚠ Assumed aluminium storefront, dark bronze', Glass: '⚠ Not chosen yet' },
  hmDoor: { name: 'Door', Material: '⚠ Assumed hollow metal door in a hollow metal frame', Size: '3′-0″ × 7′-0″ (⚠ height assumed)' },
  roofTbd: { name: 'Roof', Note: '⚠ Not on the plan: shape, pitch and roofing not chosen yet' },
  meter: { name: 'Electric meter', Note: '⚠ Size typical' },
  outlet: { name: 'Outlet', Note: '⚠ Assumed from the ⌽ symbol on the plan' },

  // the new interior and second floor
  awning: { name: 'Awning', Material: 'Black powder-coated steel frame and tie rods; standing-seam metal top (raised seams every 16″) to match the roof; cedar slat soffit; LED downlights', Note: '⚠ To be engineered' },
  maple: { name: 'Cabinets', Material: 'Natural maple, flat-panel (slab) doors, clear matte finish', Note: '⚠ Maker not chosen yet' },
  drywall: { name: 'Walls', Material: 'Gypsum board (drywall) on 2×4 studs, painted white, flush (no baseboard)' },
  drywallCeiling: { name: 'Ceiling', Material: 'Gypsum board, painted flat white' },
  doorSlab: { name: 'Door', Material: 'Flat slab door, painted black, black lever or pull', Note: '⚠ Make not chosen yet' },
  oakFloor: { name: 'Floor', Material: 'Wide-plank white oak (7″), matte finish', Note: '⚠ Not chosen yet' },
  porchCeiling: { name: 'Patio ceiling', Material: 'Tongue-and-groove cedar boards, clear finish' },
  porchWall: { name: 'Patio wall', Material: '2×6 framed knee walls and posts, charcoal siding both sides; insect screen above' },
  screen: { name: 'Screen', Material: 'Charcoal fibreglass insect screen in black aluminium frames' },
  patioFloor: { name: 'Patio floor', Material: 'Porcelain pavers on a waterproof membrane over the floor framing, sloped to drain' },
  siding: { name: 'Siding', Material: 'Charcoal vertical siding (fibre cement or metal)', Note: '⚠ Not chosen yet' },
  gutter: { name: 'Gutters and downspouts', Material: 'Seamless aluminum, .032″ thick, black: 6″ K-style gutters and 3″ × 4″ downspouts', Note: 'Versions 9 and 12 · main roof only' },
  gutterGuard: { name: 'Gutter guard', Material: '6-ONE-18-GUARD, The Brothers That Just Do Gutters', Note: '⚠ Part number and fit to be confirmed by the installer' },
  gutterDrain: { name: 'Downspout drain', Material: 'Solid 4″ pipe, buried, to a pad of stones at the foot of the bank', Note: 'Versions 9 and 12 · separate from the footing drain' },
  skylight: { name: 'Skylight', Material: 'Fixed curb-mounted low-E glass skylight, about 2′ × 4′, black frame, on a 6″ curb (2×6 framing) flashed in metal the roof colour; drywall light well', Note: '⚠ Maker not chosen yet' },
  cedarSiding: { name: 'Siding', Material: 'Natural western red cedar, vertical, clear penetrating stain', Note: 'Version 7 (Pacific Northwest)' },
  cmuClad: { name: 'Concrete block wall, clad', Material: 'Concrete block (8 × 8 × 16) with furring and charcoal-stained vertical wood siding outside', Note: 'Version 7 (Pacific Northwest)' },
  stoneWainscot: { name: 'Stone wainscot', Material: 'Stacked natural stone veneer on the block, with a sawn stone cap (ledge)', Note: 'Version 7 (Pacific Northwest) · ⚠ Stone not chosen yet' },
  clerestory: { name: 'Clerestory', Material: 'Fixed windows in black aluminium frames, low-E glass, in a 2×6 wall on a beam', Note: 'Version 8 · ⚠ Beam and posts to be engineered' },
  boardBatten: { name: 'Siding', Material: 'Natural cedar vertical boards, clear penetrating stain, on the second floor and the gables', Note: 'Version 9' },
  boardBattenGrey: { name: 'Concrete block wall, clad', Material: 'Concrete block (8 × 8 × 16) furred out and clad in board-and-batten (fibre cement or engineered wood), taupe-brown (about #6B5C4F), carried up the second-floor walls to the top of the porch roof', Note: 'Version 9 · ⚠ Paint to be matched (a warm taupe-brown)' },
  brickWainscot: { name: 'Brick wainscot', Material: 'Tan modular brick veneer (about #B39673) with cream mortar, on the block, under a cast stone cap', Note: 'Version 9 · ⚠ Brick not chosen yet' },
  porchRoof: { name: 'Front porch', Material: 'Standing-seam metal roof sloped 3-in-12 on a timber frame, 6′-0″ deep, 8×8 cedar posts, cedar ceiling, LED downlights', Note: 'Versions 9 and 12 · ⚠ To be engineered' },
  porchSlab: { name: 'Porch slab', Material: 'Broom-finished concrete on gravel, sloped to drain', Note: 'Version 9' },
  pergola: { name: 'Pergola', Material: 'Black powder-coated aluminium rafters, beams and post', Note: 'Version 10 · ⚠ To be engineered' },
  glassEntryDoor: { name: 'Entry door', Material: 'Full-lite fiberglass entry door: insulated low-E tempered glass in a fiberglass border (5″ stiles and top rail, 10″ bottom rail), painted to match the trim', Size: '3′-0″ × 7′-0″', Note: '⚠ Maker not chosen yet' },
  cornerFlashing: { name: 'Corner flashing', Material: 'Formed metal outside corner trim, 4″ × 4″, painted to match the dark siding; the siding panels tuck into it', Note: '⚠ Gauge and maker not chosen yet' },
  metalSidingLight: { name: 'Siding', Material: 'Mid grey vertical metal siding (about #868B8F), concealed-fastener panels, on the second floor and the gables, above the stone or the bare block', Note: 'Versions 9 and 12 · ⚠ Maker and colour to be chosen' },
  stoneVeneerV9: { name: 'Concrete block wall, stone faced', Material: 'Concrete block (8 × 8 × 16) with 3″ of rigid foam outside, 1×4 furring, cement board and thin grey stacked stone veneer (15 lb per sq ft or less) from about 8″ above the ground to the top of the porch roof (10′-6″), slim stone cap', Note: 'Version 9 · ⚠ Stone not chosen yet' },
  boardBattenWhite: { name: 'Siding', Material: 'White board-and-batten (fibre cement or engineered wood), on the second floor and the gables', Note: 'Version 11 · ⚠ Colour to be chosen' },
  exteriorFoam: { name: 'Rigid insulation (outside)', Material: '3″ rigid foam in two layers, seams staggered and taped, about R-17: foil-faced polyiso, with XPS from 12″ above the ground down', Note: 'Versions 9, 10 and 11 · ⚠ Screws through it to be engineered' },
  wallBatts: { name: 'Wall insulation, second floor', Material: 'R-21 batts, 5½″, between the 2×6 studs', Note: '⚠ Assumed; the code may also ask for foam over the studs' },
  roofBatts: { name: 'Roof insulation', Material: 'R-30 high-density batts, 8¼″, between the 2×10 rafters, 1″ vent gap above; 3½″ of foam under the rafters brings the roof to about R-50', Note: 'Versions 9, 10 and 11 · ⚠ Confirm with the inspector' },
  roofFoam: { name: 'Roof foam (inside)', Material: '3½″ foil-faced polyiso in two layers, about R-20, under the rafters; 1×3 strapping and ½″ drywall over it', Note: 'Versions 9, 10 and 11 · ⚠ Screw length for the strapping to be confirmed' },
  floorBatts: { name: 'Porch floor insulation', Material: 'R-38 batts, 10¼″, between the 2×12 joists over heated rooms', Note: '⚠ Assumed' },
  cmuCladFoam: { name: 'Concrete block wall, insulated and clad', Material: 'Concrete block (8 × 8 × 16) with 3″ of rigid foam outside, 1×4 furring both ways and charcoal-stained vertical wood siding', Note: 'Version 10' },
  cmuCladWhite: { name: 'Concrete block wall, clad', Material: 'Existing concrete block (8 × 8 × 16) with 3″ of rigid foam outside, 1×4 furring both ways and white board-and-batten to match the second floor; all openings new, the old ones filled with block', Note: 'Version 11 · ⚠ Lintels to be designed' },
  raisedOakFloor: { name: 'Floor', Material: 'White oak on ¾″ T&G subfloor, on the raised post-and-beam floor over the crawl space', Note: 'Versions 9–11 · ⚠ Finish not chosen yet' },
  cmuBare: { name: 'Concrete block wall, bare', Material: 'Existing concrete block (8 × 8 × 16), 8′ high, cleaned and repointed, left bare outside with a clear breathable water repellent; painted inside', Note: 'Version 12 · ⚠ Not insulated' },
  roofFraming12: { name: 'Roof framing', Material: '2×12 Douglas fir-larch rafters at 16″ on centre, structural ridge beam', Note: 'Version 12 · ⚠ Ridge beam, its posts and the rafter connections to be engineered' },
  roofBatts12: { name: 'Roof insulation', Material: 'R-30 batts, 9½″, between the 2×12 rafters, with a 1¾″ vent gap above', Note: 'Version 12 · ⚠ Confirm R-30 with the inspector' },
  slabPlank: { name: 'Floor', Material: 'Waterproof oak-look plank on an underlayment with a vapour barrier, on the existing slab', Note: 'Version 12 · hides the patched trenches · ⚠ Test the slab for damp and level it first' },
  cutSlab: { name: 'Existing slab', Material: 'Concrete slab on grade, sawn and broken out along the trenches, then patched with new concrete doweled to the old', Note: '⚠ Thickness and reinforcing not known: scan it before cutting' },
  slabTrench: { name: 'Trench', Material: 'PVC drains and sleeved PEX on compacted gravel, a new 15-mil vapour barrier, 4″ of concrete with #4 bars at 16″', Note: 'Version 12' },
  blockTopWall: { name: 'Short wall on the block', Material: '2×8 Douglas fir studs at 16″ on a pressure-treated sill, double top plate, plywood sheathing', Note: 'Version 12 · ⚠ Anchor bolts and straps to be engineered' },
  miniSplit: { name: 'Mini-split head', Material: 'Wall-mounted ductless heat pump head, cold-climate model', Note: '⚠ Maker not chosen yet; sized by the installer' },
  crawlSlab: { name: 'Existing slab', Material: 'Concrete slab on grade, sealed, with a 10-mil vapour barrier over it', Note: '⚠ Thickness and condition not known' },
  crawlJoists: { name: 'First floor joists', Material: '2×6 Douglas fir-larch No. 2 at 16″ on centre, in hangers' },
  crawlLedger: { name: 'Ledger', Material: 'Pressure-treated 2×6, anchored to grouted block' },
  crawlGirder: { name: 'Floor beam', Material: '4×6 Douglas fir-larch No. 2, flush with the joists' },
  crawlPost: { name: 'Post', Material: 'Pressure-treated 4×4, galvanized post base and cap, 12″ × 12″ × 8″ concrete pier' },
  pavedPorch: { name: 'Porch and stoops', Material: 'Stone pavers on compacted gravel, held by a stone edge, sloped to drain', Note: 'Versions 9–12' },
  bankSteps: { name: 'Bank steps and walls', Material: 'Natural stone on compacted gravel, with a drain behind the walls', Note: 'Versions 9–11 · ⚠ Footings below frost to be designed' },
  belowGrade: { name: 'Below-ground waterproofing', Material: '60-mil waterproof membrane on the block, drainage board outside the foam, 4″ perforated drain in washed stone at the footing', Note: 'Versions 9, 10 and 11 · ⚠ Footing size and depth to be found by digging' },
  roofMetal: { name: 'Roof', Material: 'White standing-seam metal roof, 16″ panels with raised 1½″ seams, 5-in-12 pitch', Note: '⚠ Maker and gauge not chosen yet' },
  ledLights: { name: 'Lighting', Material: '4″ recessed LED wafer lights, 2700–3000 K, dimmable; LED tape under the kitchen uppers and the stair treads', Note: '⚠ Fixtures not chosen yet' },

  // used by the viewer's Framing layer (js/houseBuilder.js refers to these keys)
  studFraming: { name: 'Wall framing', Material: 'Kiln-dried SPF studs and plates, doubled 2× headers' },
  roofFraming: { name: 'Roof framing', Material: '2×10 Douglas fir-larch rafters at 16″ on centre (R-30 high-density batts with a 1″ vent space), structural ridge beam', Note: '⚠ Ridge beam, its posts and the rafter connections to be engineered' },
  floorJoists: { name: 'Floor joists', Material: '2×12 Douglas fir-larch No. 1 at 12″ on centre, on hangers from 2×12 PT ledgers; ¾″ T&G subfloor', Note: 'Clear span 18′-9¼″; see STRUCTURE.md · ⚠ To be checked by an engineer' },
};
