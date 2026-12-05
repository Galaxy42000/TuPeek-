# New building: 3D model

An interactive 3D model of a new building, using the same browser viewer as the TuPeek house in the folder above (Three.js, no build step). This folder has everything it needs, so it can also be moved into a repository of its own.

**Live site (once GitHub Pages is on for the repository):** https://galaxy42000.github.io/TuPeek-/new-building/

**Status:** starter example. `rooms/building.js` holds a simple **10′ × 10′ house with 10′ walls and a peaked (gable) roof**: a front door and a window in each side wall. It will be replaced by the official blueprint.

## Blueprint view

Tick **Blueprint** to draw the model as a blueprint: white lines on blue grid paper, with a title block (building, sheet, view, date) in the corner. It works from any camera: Overview, Eye level, **Top down** (the floor plan), **Front** and **Side** (elevations), Walk, or any angle you orbit to. Framing, Roof, Cut away walls and the room menu all work with it; untick it to go back to the 3D model.

- **Front** and **Side** look square on to the building's front (`front` in `rooms/building.js`, a plan side) and its right-hand side, with the walls up. **Top down** cuts the walls away for the floor plan; untick Cut away walls there for the roof plan.
- Surfaces are filled with the paper colour, so lines behind them stay hidden, as on a drawing. Glass is left clear.
- Seams where an object is built from several pieces side by side (a wall each side of a door, the siding under a gable) are left out (`js/blueprint.js`).
- The views are in perspective, so the drawing is not to scale: use the dimensions and the click-to-inspect panel for sizes.

## What to edit

Everything about the building is in `rooms/`, in **inches**. The viewer code in `js/` started as a copy of TuPeek's and normally doesn't need to change for a new plan.

| File | What it holds |
| --- | --- |
| `rooms/building.js` | Walls, doors, windows, rooms, dimensions, and every optional part listed below |
| `rooms/materials.js` | Materials and finishes shown when you click something |
| `rooms/site.js` | Which way the top of the plan faces (true north) |
| `rooms/index.js` | The room menu: built from `rooms` in `building.js` automatically |

The viewer code is in `js/`. `js/blueprint.js` makes the blueprint lines, and `js/main.js` switches the Blueprint view on and off.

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
- `roof`: a gable roof (`ridge`, `pitch`, `plate`, overhangs), with fascia, soffits, and the siding and corner boards on the outside walls; see `js/roofBuilder.js`
- `front`: the plan side the front of the building faces (default `'south'`), for the Front and Side views
- `views`: camera presets, `{ name: { pos: [x, y, z], target: [x, y, z] } }`

### Differences from the TuPeek viewer

- **Roof:** `js/roofBuilder.js` builds a plain gable roof, and the roof part of `js/framingBuilder.js` frames it with rafters, a ridge board and ceiling joists (TuPeek's builders model its own hip, shed and porch roofs). A roof with hips, valleys or more than one ridge will need the builder extended. Without a `roof`, outside walls show plain wall-colour faces instead of siding.
- **Blueprint** checkbox, **Front** and **Side** views and the title block are only in this copy so far.
- **Stone skirt:** setting `grade` below about −1 draws a stacked-stone skirt from the ground up to the floor (TuPeek's look).

## Running locally

ES modules need to be served over HTTP. From the repository root:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000/new-building/.

Viewer controls, the click-to-inspect panel, the flicker (z-fighting) checks (`?check`, `?raw`, `tupeek.checkOverlaps()`) and the rest all work as described in the main [README](../README.md).
