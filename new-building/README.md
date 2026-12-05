# 3088 Delps: 3D model

An interactive 3D model of a new building, using the same browser viewer as the TuPeek house in the folder above (Three.js, no build step). This folder has everything it needs, so it can also be moved into a repository of its own.

**Live site (once GitHub Pages is on for the repository):** https://galaxy42000.github.io/TuPeek-/new-building/

**Status:** modeled from the hand-drawn floor plan "3088 DELPS" (¼″ = 1′-0″). One open room, **40′-0″ × 20′-0½″** outside, with **8 × 8 × 16 concrete block (CMU) outside walls**:

- three 3′-0″ doors, nine windows and a glass storefront across the east side, all placed by the plan's dimensions;
- the existing fireplace on the north side, of large natural river stone;
- the seam in the concrete slab, the electric meter, the water service (H₂O) and the three ⌽ symbols, which are assumed to be outdoor outlets.

The plan gives only positions and widths. Every height, the roof (a gable, ridge east–west), the fireplace's firebox and chimney, and the finishes are assumptions, marked ⚠ in `rooms/building.js` and in the click-to-inspect notes.

## Blueprint view

Tick **Blueprint** to turn the model into flat **2D drawings**, like the sheets of a printed blueprint: white lines on blue grid paper, with a title block (building, sheet, view, a graphic scale bar, date). The camera is orthographic (no perspective) and only pans and zooms: drag to pan, scroll or pinch to zoom. Untick Blueprint to go back to the 3D model. The sheets:

| Sheet | What it shows |
| --- | --- |
| **Floor plan** | A horizontal section cut 4′-0″ above the floor, seen from straight above. Walls the cut passes through are outlined and hatched, with gaps at doors and windows; swing doors are drawn open with their swing arc; the roof's edge and ridge are dashed. Room names and sizes and the plan dimensions are labelled. |
| **Roof plan** | The building from straight above, roof on. |
| **Front**, **Back**, **Left**, **Right** | Elevations square on to each side (left and right as you face the front: `front` in `rooms/building.js`), with a ground line. In a single room's view (room menu) they are **interior elevations**: cut through the middle of the room, looking at the far wall. |

- Framing works on every sheet: the plan then shows the studs, or the concrete blocks, cut through instead of hatching, and so do Roof, All labels and clicking things for their details.
- Lines behind a surface stay hidden, as on a drawing; seams where an object is built from several pieces are left out. The plan's section lines, hatching, door swings and roof outline come from `js/blueprint.js`.
- The scale bar follows the zoom, so measure with it (or click something for its exact size); the screen has no fixed scale like ¼″ = 1′-0″.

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
- `environment`: the yard (Surroundings checkbox)
- `construction: 'cmu'`: outside walls of 8 × 8 × 16 concrete block (bare block outside, painted inside, running up the gables); Framing then shows the block coursing with a lintel over each opening (`blockFraming` in `js/framingBuilder.js`). A wall can set its own `construction`
- `fireplaces`: a masonry fireplace built into a wall (`masonry: 'riverStone'` or `'brick'`), with its firebox, hearth and chimney
- `slabJoints`: control joints (seams) in a concrete floor slab; `palette.floorType: 'concrete'` draws the floor as concrete
- doors: `door: 'pair'` is a pair of hinged doors
- `roof`: a gable roof (`ridge`, `pitch`, `plate`, overhangs), with fascia, soffits, and the siding and corner boards on the outside walls; see `js/roofBuilder.js`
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
