# New building: 3D model

An interactive 3D model of a new building, using the same browser viewer as the TuPeek house in the folder above (Three.js, no build step). This folder has everything it needs, so it can also be moved into a repository of its own.

**Live site (once GitHub Pages is on for the repository):** https://galaxy42000.github.io/TuPeek-/new-building/

**Status:** blank slate. `rooms/building.js` holds a **placeholder** shell (one 32′ × 24′ room with a door and a window) until the floor plan is modeled.

## What to edit

Everything about the building is in `rooms/`, in **inches**. The viewer code in `js/` is a copy of TuPeek's and normally doesn't need to change.

| File | What it holds |
| --- | --- |
| `rooms/building.js` | Walls, doors, windows, rooms, dimensions, and every optional part listed below |
| `rooms/materials.js` | Materials and finishes shown when you click something |
| `rooms/site.js` | Which way the top of the plan faces (true north) |
| `rooms/index.js` | The room menu: built from `rooms` in `building.js` automatically |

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
- `roof`: roof, fascia, soffits, siding and corner boards (see below)
- `views`: camera presets, `{ name: { pos: [x, y, z], target: [x, y, z] } }`

### Things still shaped like TuPeek

- **Roof:** `js/roofBuilder.js` and the roof part of `js/framingBuilder.js` model TuPeek's own roof (a gable roof, a hip roof over the living room, a shed roof over the bedroom wing and an entry porch). The new building has no `roof` yet; when we know its roof, the builder gets reworked for it. Without a roof, outside walls show plain drywall-colour faces instead of siding.
- **Stone skirt:** setting `grade` below about −1 draws TuPeek's stone skirt from the ground up to the floor.

## Running locally

ES modules need to be served over HTTP. From the repository root:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000/new-building/.

Viewer controls, the click-to-inspect panel, the flicker (z-fighting) checks (`?check`, `?raw`, `tupeek.checkOverlaps()`) and the rest all work as described in the main [README](../README.md).
