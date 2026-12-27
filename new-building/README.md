# 3088 Delps: 3D model

An interactive 3D model of a new building, using the same browser viewer as the TuPeek house in the folder above (Three.js, no build step). This folder has everything it needs, so it can also be moved into a repository of its own.

**Live site (once GitHub Pages is on for the repository):** https://galaxy42000.github.io/TuPeek-/new-building/

**Status:** the existing shell from the hand-drawn plan "3088 DELPS" (¼″ = 1′-0″), with a new design for a **3-bedroom, 2-bath house with a large kitchen** and a **second story**:

- **Existing:** one storey, **40′-0″ × 20′-0½″** outside, 8 × 8 × 16 concrete block walls with their doors, windows and the east storefront placed by the plan's dimensions; the river stone fireplace on the north side (removed in the new design, its opening filled with block); the seam in the slab, the meter, the water service and the ⌽ outlets.
- **First floor (new inside, from the owner's sketch):** 9′ ceilings. Bedroom 1 (with a closet under the stair landing) and bath 1 (corner shower) at the west end. A straight open-riser stair between them, climbing north from the side door D3. One open kitchen, dining and living space: a counter running from the refrigerator by door D1 along the north wall (upper cabinets over it), round the corner and down the east wall with the sink, and an island with an induction cooktop.
- **Second floor (new, designed around the stair):** wood-framed walls on the block. About 500 sq ft enclosed at the west end: bedrooms 2 and 3, a hall round the stairwell with glass guards, bath 2, a laundry, and a sitting nook with a 5′ sliding door to the patio. The ceilings are 9′ at the walls and rise with the roof. The east 15′ is a covered patio screened above 36″ walls.
- **Awnings:** modern flat canopies, 3′-6″ deep at 8′ up: one 38′ long along the south side, and a 7′ one over the north door D1. Black steel with tie rods to the wall, a cedar slat underside and LED downlights.
- **Entry doors:** D1, D3 and D4 are full-lite glass entry doors on every version: insulated low-E tempered glass in a fiberglass border (5″ stiles and top rail, 10″ bottom rail, a moulded edge round the glass), in the door colour (`lites: 1, glass: 'clear', frame: 'fiberglass'`).
- **Roof:** white standing-seam metal on every version, with raised 1½″ seams every 16″ (the awnings' tops are the same standing-seam metal), with a 2′ × 4′ curb-mounted skylight (on a 6″ curb, flashed in the roof colour) over each upstairs bedroom (two over version 2's primary bedroom); `palette.roofType: 'metal'` and `skylights` in the config.
- **Roof shape:** a 5-in-12 gable, ridge east–west, over the whole second floor.
- **Finishes:** modern, with natural maple cabinets throughout, with recessed LED lights in every room, LED strips under the kitchen uppers and the stair treads, and pocket doors to the baths, the upstairs bedrooms, the laundry and the closet.

**Eleven versions, side by side.** The room menu opens on **All versions**: versions 1, 2 and 4 to 12 in a row (3 was removed), 20′ apart, each labelled on the ground in front, with a group in the menu for each one on its own (whole building, each floor, each room).

- **Version 1** (`rooms/building.js`): the design above.
- **Version 2** (`rooms/building2.js`): version 1 with the two upstairs bedrooms made one primary bedroom with an attached bath and a walk-in closet (2 bedrooms, 3 baths).
- **Version 4** (`rooms/building4.js`): the first floor from the owner's fourth sketch, with the stair along the north wall at the west end, bedroom 1 filling the rest of the west end, bath 1 off a short hall from the foot of the stair (side door D3 becomes a high window in its shower), and a U-shaped kitchen round the east end. The second floor is rearranged round the new stairwell: a hall along it to a glass door out to the patio, a laundry, and bedroom 2, bath 2 and bedroom 3 along the south side.
- **Version 5** (`rooms/building5.js`): the first floor from the owner's fifth sketch, with bath 1 in the south-west corner, bedroom 1 in the north-west with a hallway beside it from the entry round into the kitchen, the stair running north–south in the middle and climbing north from the entry at door D3, and the kitchen against the stair's back wall (fridge, range and hood) and along the south wall (sink, dishwasher), with an island, dining by the storefront and a living area. The second floor is rearranged round the new stairwell: bedrooms 2 and 3 at the west end, a hall round the stairwell to bath 2, the laundry and a glass door out to the 13′ screened patio.
- **Version 6** (`rooms/building6.js`): the stair runs along the south wall, starting beside side door D3 (by bath 1) and climbing east, and bedroom 1 is 12′-0″ wide, with a built-in closet and a sliding door into bath 1; the kitchen is L-shaped. It is built on `rooms/southStairPlan.js`, a base plan that is not in the menu (versions 5 and 7 to 10 depend on it too). Upstairs the screened patio is at the west end (12′-6″ × 20′); east of it are bath 2 (next to the patio) and bedrooms 2 and 3 side by side along the north side, a hall from the patio door along the stairwell to the landing at the top of the stair, and the laundry off the landing.
- **Version 7** (`rooms/building7.js`): version 6's layout with a **Pacific Northwest** exterior, the first of the exterior-style studies: natural cedar vertical siding upstairs, the block clad in charcoal-stained vertical siding downstairs, a dark standing-seam metal roof with deep overhangs, open eaves with a cedar underside and exposed rafter tails, timber outlookers and knee braces at the gables kept above the windows, a 3′ stacked-stone wainscot with a stone cap round the base, awnings with a level underside and a top sloped 3-in-12 to shed leaves, and a second, larger east window in bedroom 3 (`roof.timbers`, `palette.cmuClad`, `palette.wainscot`, awning `slope`).
- **Version 8** (`rooms/building8.js`): version 7 with a **split-gable roof**. The north slope (5-in-12) overhangs the north wall by 4′. The south slope (also 5-in-12) is raised 2′-4″ at the ridge line, overhangs the south wall by 4′, and carries on 3′ north past the ridge over the north slope. A continuous 18″ band of clerestory windows fills the step the whole length of the ridge, and the rooms south of the ridge get taller vaulted ceilings (`roof.split`). The first-floor awnings are 4′-0″ deep, out as far as the 4′ roof overhang (so also on version 10).
- **Version 9** (`rooms/building9.js`): a design for the site, 3088 Delps Road, Danielsville, PA, in hardwood forest at the foot of Blue Mountain with snow, heavy leaf fall, shade and insects. It uses version 6's plans under a mountain-modern exterior:
  - a steeper 8-in-12 black standing-seam roof that sheds snow and leaves, with no valleys, echoing the garage;
  - grey stacked stone from the ground to the top of the porch roof (10′-6″), all the way round, and mid grey vertical metal siding above on the second floor and gables (with a black roof and cedar soffits and posts); two triangular screened windows in the west gable over the screened patio;
  - 2′ overhangs with cedar soffits;
  - 6″ black gutters with 6-ONE-18-GUARD gutter guards on the main roof's north and south eaves, falling to 3″ × 4″ downspouts on the east wall (`rooms/gutters9.js`, `js/gutterBuilder.js`); none on the porch roof or canopy;
  - a 6′-deep covered front porch the length of the south side, on four cedar posts, its paved floor one step above the ground;
  - the first floor raised 37″ over the existing slab, as version 11's, for a crawl space 30″ clear, and every drain laid out in it (`rooms/crawl9.js`, shared with version 10; the "Crawl space and drains" view; printable sheets: `drawings/v9-v10-raised-floor-and-drains.pdf`, made by `node drawings/make9.mjs`);
  - a sloped canopy over the north door;
  - the screened patio upstairs.
  - **Landscaping** (Surroundings, on when it opens):
    - no trees on version 9 (an open site, `siteLandscape({ trees: false })`); versions 7, 8 and 10 keep them: the existing oak, maple and white pine 25′+ from the house, a new dogwood, and open woods thinned to a third;
    - a lawn clearing, and the gravel drive up the west side of the house (with a parking spur by the porch), round the north side past the north door, and curving round behind the house to the existing garage about 100′ north and 100′ east;
    - bluestone steps from the parking spur onto the porch and from the north door to the drive;
    - native beds on the west, south and east sides of the foundation, lawn up to the north wall (ferns, hostas, coneflower, black-eyed Susan, little bluestem, low junipers under the storefront);
    - a rain garden for the downspouts;
    - a bluestone fire-pit patio on the east side, off the north door by a stone path;
    - split rail along the road.
  - The same landscaping is on versions 7 and 8 (`rooms/landscape.js`, shared). They have no front porch, so their front beds sit against the south wall between the doors, with a bluestone walk from the parking spur to both doors. The drive arcs wide round the north-west corner, its near edge about 38′ off the north wall, clear of the well head (30′ north of the north wall, 15′ east of the west wall).
- **Version 10** (`rooms/building10.js`): version 8 with the upstairs porch split in two. The south half stays screened, closed off by a screened wall with a screen door. The north half is an open porch under the roof, with modern black steel railings (posts, flat top rail, horizontal bars 3½″ apart, 42″ high); guards take `style: 'rail'`. The open porch is open to the sky under a black aluminium pergola. The roof's north slope stops at the porch, and the plumb black aluminium rafters run out to the eave line on a beam along the open north edge and a corner post (`roof.open`, `exposedRafters`). The first floor's charcoal siding carries up the second-floor walls to the window sills, 2′ above the floor, with cedar above (`palette.upperBand`); the band wraps the wall ends so the cedar stops at it.
  - The first floor is raised 37″ like version 9's, with a paved stoop at each outside door; the stone base stands about 3′ above the raised ground.
- **Version 11** (`rooms/building11.js`): a fresh layout that keeps only the existing block shell (40′-0″ × 20′-0½″); every door and window is new. A 3-bedroom, 2-bath house with a laundry:
  - first floor: the primary bedroom and its walk-in closet at the west end, bath 1 (walk-in shower) beside them with pocket doors from both the bedroom and the living area, so it is reached without going through a bedroom, and one open great room: living by the front door under the second floor, then dining and the kitchen (a full-length run on the east wall under a wide window, and an island with the cooktop) open to the roof: double height under the vaulted ceiling, about 23′ at the ridge, with high windows north and south and a glass wall in the east gable;
  - the first floor is raised 37″ over the existing slab (30″ of clear crawl space) on a post-and-beam floor (2×6 joists, flush 4×6 beams, posts on piers), with every drain laid out in the crawl space, porches and steps at the doors, and the block walls raised to keep 9′ ceilings (`rooms/crawl11.js`, `js/crawlBuilder.js`, the "Crawl space and drains" view; printable sheets: `drawings/v11-raised-floor-and-drains.pdf`, made by `node drawings/make.mjs`);
  - an open-riser stair along the north wall of the great room, climbing west;
  - second floor (about 400 sq ft, over the west end): bedrooms 2 and 3, bath 2 (tub, skylight) and the laundry off a hall at the top of the stair; skylights over the bedrooms;
  - outside: white board-and-batten over the block and the second floor, black standing-seam roof, black windows, cedar soffits; canopies over the front and sliding doors and the back door.
- **Version 12** (`rooms/building12.js`): version 9's layout on the existing slab, with a 6-in-12 roof and 3′ north and south overhangs (version 9's: 8-in-12, 2′) and the front porch's roof carried 2′ past its posts (`pitch`, `eaves` and `porchEave` in `siteHouse()`). (The number was used once before, for a layout that was removed.) It shares `siteHouse()` in `rooms/building9.js`, so changes to version 9 carry over.
  - No crawl space, and no soil banked against the house: the ground stays 4″ below the slab, with the porch and stoop just above it.
  - The 8′ block walls stay, with a short 2×8 wall on top to bring the ceilings to 9′-0″ (`blockTop`).
  - Upstairs siding is vertical board and batten vinyl, mid grey (`palette.sidingStyle: 'boardBatten'`).
  - The first floor's block is bare outside (`bareBlock`): no stone, foam or furring. Inside, 2″ of rigid foam (about R-13), strips and drywall line it (`rooms/insideFoam.js`), so the first-floor rooms are 3¼″ smaller at each outside wall. The upstairs metal siding comes down to the top of the block.
  - The roof is 2×12 rafters with R-30 batts and no foam (`rafters`).
  - As little of the slab is broken out as possible, about 19 sq ft: each group of drains goes out through the south wall and they are collected outside it, bath 2 drains west through five second-floor joists and south over bath 1's east wall, coming down inside its thickened end, and the water lines run overhead (`rooms/slab12.js`, `js/slabBuilder.js`; the "Under-slab plumbing" view, with a dimensioned blueprint).
  - Upstairs, bedrooms 2 and 3 are one large bedroom (21′-1″ × 11′-11½″), so it is a two-bedroom, two-bath house. Both porch ceilings are tongue-and-groove pine.
  - The stair has a stock wood handrail, painted newels and black metal balusters, on the open side and round the stairwell, in place of glass.
  - **Materials** lists the whole house in two parts, each with its own total: make it weathertight, then finish the house (`rooms/estimate12.js`, made by `estimate/make_v12.py`, which also writes `estimate/v12-materials.xlsx`).
  - A lumber and sheathing list for the envelope, to send out for bids: `estimate/v12-lumber-bid.xlsx` and `.pdf`, made by `estimate/make_lumber12.py`.
  - Ductless mini-splits: three wall heads on two outdoor units (`rooms/heat12.js`; the Heating view). The propane water heater and backup stove are as version 9.
- **Exterior insulation (versions 9–11):** 3″ of rigid foam and furring outside the first floor's block, behind the stone or siding, with its own Insulation views and an Insulation checkbox, with a switch for each part (`js/insulationBuilder.js`, `palette.exteriorFoam`, `rooms/exteriorFoam.js`); see `STRUCTURE.md`.
- **Materials list (version 9):** a Materials checkbox opens an itemized cost list beside the model, with brands, a bar for each part of the house, and quantities and prices you can change (`js/materialsPanel.js`). The list is `rooms/estimate9.js`, made with the spreadsheet by `estimate/make_v9.py`; changes people make are kept apart from it, in the page's shared data on claude.ai or in the browser elsewhere;
- **Roof insulation (versions 9–11):** 3½″ of rigid foam under the rafters, below the R-30 batts, about R-50 in all (`rooms/roofFoam.js`).
- **Corner flashing (versions 7–10):** every outside corner of the dark siding (the clad block, and version 10's band) has a 4″ × 4″ formed metal corner in the siding's colour, from the stone cap up to the top of the dark siding.

Versions 2 to 10 are built from version 1, so changes to its shell, finishes and awnings carry over. The side-by-side view is `rooms/both.js` (`twins` in `js/houseBuilder.js`); stairs can also run east–west (`along: 'x'`).

**Structure:** the second floor is 2×12 Douglas fir-larch No. 1 joists at 12″ on centre, clear-spanning 18′-9¼″ between the block walls on ledgers (floor to floor 10′-1½″, first-floor ceilings 9′-0″), and the roof is 2×10 rafters at 16″ for R-30 insulation with a structural ridge beam. Every version's stair is checked for risers, treads, headroom and landings. The calculations are in [STRUCTURE.md](STRUCTURE.md). Framing shows the joists, headers and trimmers.

Everything not on the original plan is a design proposal or an assumption, marked ⚠ in `rooms/building.js` and in the click-to-inspect notes. The room menu has **First floor** and **Second floor** views, and the blueprint has a plan sheet for each floor.

## Blueprint view

Tick **Blueprint** to turn the model into flat **2D drawings**, like the sheets of a printed blueprint: white lines on blue grid paper, with a title block (building, sheet, view, a graphic scale bar, date). The camera is orthographic (no perspective) and only pans and zooms: drag to pan, scroll or pinch to zoom. Untick Blueprint to go back to the 3D model. The sheets:

| Sheet | What it shows |
| --- | --- |
| **1st floor**, **2nd floor** | A horizontal section cut 4′-0″ above that floor, seen from straight above. Walls the cut passes through are outlined and hatched, with gaps at doors and windows; swing doors are drawn open with their swing arc; the roof's edge and ridge are dashed. Room names and sizes and the plan dimensions are labelled. Room names and stair arrows are lettered on the drawing; with **Dimensions** on, strings along each side give the openings, the inside walls and the overall size, worked out from that floor's walls (`js/planDims.js`). |
| **Roof plan** | The building from straight above, roof on. With **Dimensions** on: skylights, overhangs and the size of the roof. |
| **Front**, **Back**, **Left**, **Right** | Elevations square on to each side (left and right as you face the front: `front` in `rooms/building.js`), with a ground line. Left and Right mark each roof's slope with a triangle (its rise over 12), with or without **Dimensions**. In a single room's view (room menu) they are **interior elevations**: cut through the middle of the room, looking at the far wall. With **Dimensions** on they show the wall, ceiling and roof heights and the total height from the ground to the ridge, as strings of dimensions with named levels; zoom in to read them (`js/elevationDims.js`). |

- Framing works on every sheet: the plan then shows the studs, or the concrete blocks, cut through instead of hatching, and so do Roof, All labels and clicking things for their details.
- **Section A** (west to east) and **Section B** (north to south), version 12: the house cut through, with every layer of its walls, floors and roof, and dimensions. Drawn by `js/sectionDrawing.js` where the version's config has `sections`.
- **Details 1** and **Details 2**, version 12: enlarged construction details, each under the letter its bubble carries on Section B (C to M) or Section A (N to Y): wall at the slab, top of the block, eave, ridge vent, skylight curb, windows, furring strips, porch, patio floor and door, gable overhang, slab trench (cut across bath 1's, so it has no bubble) and each kind of wall. Click a bubble to go to its detail, and the detail's own bubble to go back. Drawn by `js/detailDrawings.js` with the pen in `js/drawingPen.js`.
- **Site design**, every version: lots 59 and 75 with their streams, ponds, 10-ft ground contours and side lengths, the neighboring lots drawn lightly, and the part around the house enlarged with its distances to the lot lines and nearest stream, and the well head's to the house. Each drawing has a compass. From Northampton County's GIS and aerial photos (`rooms/siteMap.js`), drawn by `js/siteDrawing.js`; not a survey. **Measure** reads in feet there.
- **Septic**, every version: a new raised sand mound west of the house (`rooms/septicPlan.js`, `js/septicDrawing.js`). It shows the ground that keeps every setback (100′ from streams and the well, 10′ from property lines, the drive and the house), the spot drawn, a backup spot across the west stream, the tanks and pressure line, a table of distances and a cross section. `drawings/septic-mound-location.pdf` is a three-sheet print of the first spot for the township (`node drawings/makeSeptic.mjs`). ⚠ Preliminary: the soil at both spots has to be tested and the design permitted.
- **Measure** (or the M key; every blueprint sheet): click two points for the distance between them. The dimension stays on that sheet, in yellow. Clicks catch corners and lines; hold Shift, or tick **Straight only**, for the distance straight across or straight up. **×** erases one, **Erase all** clears the sheet, **Undo** takes back the last change, and dragging a dimension moves it aside. On the claude.ai page they are saved with the page; elsewhere in the browser (`js/measureTool.js`).
- Lines behind a surface stay hidden, as on a drawing; seams where an object is built from several pieces are left out. The plan's section lines, hatching, door swings and roof outline come from `js/blueprint.js`.
- **Awnings** (ticked by default) shows or hides the awnings on every house, in 3D and on the sheets.
- **Dimensions** (unticked by default) shows the plan's dimension lines and figures, on the sheets and in 3D.
- **Room name** (ticked by default) shows the boxes with each room's name and size; untick it for a plan without them. It works in the 3D views too, including with All labels on.
- The scale bar follows the zoom, so measure with it (or click something for its exact size); the screen has no fixed scale like ¼″ = 1′-0″.

## Realistic look and photo render

- **Realistic** (checkbox, on by default except on touch devices): the scene is lit by a real outdoor sky photo (an HDRI: Poly Haven *Kloofendal 48d partly cloudy, pure sky*, CC0), which also shows in the windows and the metal and is the sky behind the model. The sun light is turned to match the photo's sun, from the south-south-west, so the shadows agree with the sky. Ambient occlusion (GTAO) adds soft shading where surfaces meet and under the eaves and awnings; it is left off in single-room views, whose clipped walls would still shade.
- **Photo materials:** real photos with relief and shine maps (CC0, Poly Haven and ambientCG) for the cedar siding (versions 7, 8 and 10, `palette.sidingPhoto`), the stone wainscot, the lawn, the gravel drive and the bluestone walks. The painted textures (siding, block, standing-seam roof) get relief maps worked out from their light and dark, so battens, joints and seams catch the light.
- **Photo render** (button): path-traces the current view with `three-gpu-pathtracer` for 400 samples, with true soft shadows, light bouncing between surfaces and reflections. A graphics card does it in seconds to a minute; the bar shows progress, **Save image** downloads a PNG, and moving the camera or **Close** goes back to the live view. Not offered in single-room or single-floor views (the path tracer can't clip the model).
- Files: `js/realism.js`; `assets/sky/` (the HDRI for lighting, stored as RGBE in two lossless PNGs, and a sharp backdrop whose lower half is repainted as hazy land); `assets/textures/`; libraries in `vendor/` (three.js addons, `three-mesh-bvh` 0.7.8, `three-gpu-pathtracer` 0.0.23, all MIT).

## What to edit

Everything about the building is in `rooms/`, in **inches**. The viewer code in `js/` started as a copy of TuPeek's and normally doesn't need to change for a new plan.

| File | What it holds |
| --- | --- |
| `rooms/building.js` | Walls, doors, windows, rooms, dimensions, and every optional part listed below |
| `rooms/materials.js` | Materials and finishes shown when you click something |
| `rooms/site.js` | Which way the top of the plan faces (true north) |
| `rooms/index.js` | The room menu: built from `rooms` in `building.js` automatically |

The viewer code is in `js/`. `js/blueprint.js` draws the blueprint's lines, sections and plan symbols, and `js/main.js` switches between the 3D model and the 2D sheets.

Positions use **plan directions**: north is the top of the drawing, `x` runs west → east from the building's west outside face, `z` runs north → south from its north outside face. Once `site.js` is set, the viewer shows true directions everywhere (wall names, notes, compass). Values marked ⚠ were scaled off a drawing or assumed and still need measuring.

### Parts of `building.js`

Required:

- `footprint`: rectangles `[x0, z0, x1, z1]` for the floor and ceiling outline
- `walls`: boxes `x0–x1 × z0–z1`, `inside` = the side the room is on, `exterior: true` for outside walls, and `openings` (windows, doors, cased openings) placed by `at`, the distance from the wall's north or west end
- `rooms`: the inside faces of each room's walls, which also make the room menu

Optional (see `../rooms/house.js` for a worked example of each):

- `dimensions`: dimension lines on the ground, as written on the plan
- `fixtures`: toilet, vanity, corner shower, laundry, cabinet, `box` (panels, appliances, equipment), `tank`
- `beams`: exposed steel; walls they run through are cut away around them
- `vaults`, `slopes`, `ceilings`: vaulted, single-slope and lower ceilings
- `include`: a room modeled in detail on its own (like TuPeek's `rooms/kitchen.js`, built by `js/roomBuilder.js`) and dropped in place
- `decks`, `stoneSteps`: decks and porches with their framing, and steps
- `plumbing`, `wiring`: x-ray layers for pipes and cables (Plumbing and Wiring checkboxes)
- `hvac`: heating, cooling and hot water for versions 9, 10 and 11 (Heating checkbox and the "Heating and cooling" view; `rooms/heat9.js`, `rooms/heat11.js`, `js/hvacBuilder.js`)
- `environment`: the yard (Surroundings checkbox)
- `upper`: a second floor, with its own `floor` (height above the first), `height`, walls, rooms, fixtures, `stairs`, `guards` and `floorHoles` (the stairwell); `ceilingFollowsRoof` gives it vaulted ceilings `roofDepth` below the roof, and `roofCeilings` zones (a porch's wood boards). `ceilingHeight` sets a first-floor ceiling lower than its walls
- `stairs`: straight stairs (open risers, LED-lit treads); `guards`: glass guards; walls can have `type: 'screen'` openings (screened porch) and `bothOut` (siding both sides)
- `lighting: 'led'`: recessed LED lights over every room (or a room's own `lights`), and the furniture and kitchen fixtures in `js/interiorBuilder.js` (kitchen runs, island, pendants, beds, sofas, tables, shower, tub, washer and dryer, wardrobes)
- `construction: 'cmu'`: outside walls of 8 × 8 × 16 concrete block (bare block outside, painted inside, running up the gables); Framing then shows the block coursing with a lintel over each opening (`blockFraming` in `js/framingBuilder.js`). A wall can set its own `construction`
- `fireplaces`: a masonry fireplace built into a wall (`masonry: 'riverStone'` or `'brick'`), with its firebox, hearth and chimney
- `slabJoints`: control joints (seams) in a concrete floor slab; `palette.floorType: 'concrete'` draws the floor as concrete
- doors: `door: 'pair'` is a pair of hinged doors
- `roof`: a gable roof (`ridge`, `pitch`, `plate`, overhangs), with fascia, soffits, and the siding and corner boards on the outside walls; see `js/roofBuilder.js`
- `grading`: ground filled up against the house, with a bank, a cut for the crawl space door and steps; see `rooms/grading.js` and `js/groundBuilder.js`
- `roof.ladder`: ladder framing (2×4s this many inches apart up the slope) holding the roof overhangs at the gable ends
- `front`: the plan side the front of the building faces (default `'south'`), for the Front and Side views
- `views`: camera presets, `{ name: { pos: [x, y, z], target: [x, y, z] } }`

### Differences from the TuPeek viewer

- **Roof:** `js/roofBuilder.js` builds a plain gable roof, and the roof part of `js/framingBuilder.js` frames it with rafters, a ridge board and ceiling joists (TuPeek's builders model its own hip, shed and porch roofs). A roof with hips, valleys or more than one ridge will need the builder extended. Without a `roof`, outside walls show plain wall-colour faces instead of siding.
- The **Blueprint** 2D sheets, the 3D **Front** and **Side** views and the title block are only in this copy so far.
- **Stone skirt:** setting `grade` below about −1 draws a stacked-stone skirt from the ground up to the floor (TuPeek's look), except on concrete block buildings, whose walls run down below the ground.
- **Concrete block walls, fireplaces, slab joints and pairs of doors** are only in this copy.

## Running locally

ES modules need to be served over HTTP. From the repository root:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000/new-building/.

Viewer controls, the click-to-inspect panel, the flicker (z-fighting) checks (`?check`, `?raw`, `tupeek.checkOverlaps()`) and the rest all work as described in the main [README](../README.md).
