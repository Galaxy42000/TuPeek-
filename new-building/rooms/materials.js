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

  // used by the viewer's Framing layer (js/houseBuilder.js refers to these keys)
  studFraming: { name: 'Wall framing', Material: 'Kiln-dried SPF studs and plates, doubled 2× headers' },
  roofFraming: { name: 'Roof framing', Material: 'Kiln-dried SPF rafters, ridge board and ceiling joists', Note: '⚠ Not designed yet' },
};
