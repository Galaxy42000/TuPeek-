// The new septic system: a raised sand mound west of the house, for the blueprint's Septic and
// Site design sheets (js/septicDrawing.js, js/siteDrawing.js). Feet, on rooms/siteMap.js's grid.
//
// ⚠ Preliminary. The township's sewage enforcement officer has to test the soil, approve the
// spot and permit the design.
//  • Setbacks and sizes: 25 Pa. Code §§ 73.13–73.17, 73.31, 73.52 and 73.55. The state asks for
//    50′ from streams; Moore Township's buffer (§ 300-35B) keeps absorption areas 100′ back.
//    Distances run from the edge of the bed of stone, not from the toe of the mound.
//  • Soil: the county's soils layer. "AnB" is taken as Andover (poorly drained) and "BvB" as
//    Buchanan (moderately well to somewhat poorly drained), as the soil survey names them.
export default {
  needs: { stream: 100, well: 100, line: 10, drive: 10, house: 10 }, // from the bed of stone
  tankNeeds: { stream: 25, well: 50, line: 10, drive: 10, house: 10 },
  bed: { l: 60, w: 10, longest: 90 }, // of stone; `longest`: what the first spot has room for
  berm: 9.3, // from the edge of the bed to the toe of the mound
  spots: [
    { name: 'SPOT 1', soil: 'ANDOVER', x: 1114.5, y: 951.5, turn: 68 },
    { name: 'SPOT 2', soil: 'BUCHANAN', x: 930, y: 1205, turn: 152 }, // its bed along the 750′ contour
  ],
  // from the house's block walls: feet east of the west wall and north of the north wall
  sewer: [20, -20], // where the existing sewer leaves the south wall
  porch: { x0: 1, x1: 39, roof: -27.8, posts: -26 }, // the new porch along the south wall, which the tanks keep 10′ from too
  tanks: [
    { name: ['SEPTIC TANK,', '900 GAL MINIMUM'], east: 20, north: -40.5, w: 9, d: 5 },
    { name: ['PUMP TANK'], east: 9, north: -40.5, w: 6, d: 5 },
  ],
  mains: [[[1168, 992], [1127, 958]], [[1168, 1010], [1105, 1050], [985, 1150], [945, 1195]]], // the pressure lines on from the pump tank
  // the mound's section, inches: sand for ground whose limiting zone is 20″ down, the least the state allows
  section: { limit: 20, sand: 28, stone: 10, cover: 12, shoulder: 36 },
};
