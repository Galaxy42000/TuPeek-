// Materials and finishes. Clicking something in the viewer lists the materials it is
// made of, with these attributes. `name` is the heading; every other entry is shown
// as "label: value", in the order written here, so add whatever attributes you like.
//
// How things get their materials (rooms/building.js):
//  • `surfaces` in the config sets defaults by kind of surface: floor, tileFloor,
//    walls, ceiling, windows, doors, cabinets, counter, backsplash, siding, stone, roof.
//  • Any single element (a wall, room, door, window, fixture…) can list its own
//    `materials: ['key', …]`, which replaces the default. An entry can also be an
//    object written out in place, in the same format as below.
//
// ⚠ Finishes for the new building aren't chosen yet: these are generic placeholders.
export default {
  floorTbd: { name: 'Flooring', Note: '⚠ Not chosen yet' },
  drywall: { name: 'Walls', Material: 'Gypsum board (drywall), painted', Note: '⚠ Paint colour not chosen yet' },
  drywallCeiling: { name: 'Ceiling', Material: 'Gypsum board (drywall), painted flat white' },
  windowTbd: { name: 'Window', Note: '⚠ Make and model not chosen yet' },
  doorTbd: { name: 'Door', Note: '⚠ Make and model not chosen yet' },
  sidingTbd: { name: 'Siding', Note: '⚠ Not chosen yet' },
  roofTbd: { name: 'Roof', Material: 'Asphalt shingles', Note: '⚠ Not chosen yet' },
  foundationTbd: { name: 'Foundation skirt', Note: '⚠ Not chosen yet' },

  // used by the viewer's Framing layer (js/houseBuilder.js refers to these keys)
  studFraming: { name: 'Wall framing', Material: 'Kiln-dried SPF studs and plates (2×6 outside walls, 2×4 inside walls), doubled 2× headers' },
  roofFraming: { name: 'Roof framing', Material: 'Kiln-dried SPF rafters, ridge board and ceiling joists', Note: '⚠ Not designed yet' },
};
