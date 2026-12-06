import v1 from './building.js';
import v2 from './building2.js';
import v3 from './building3.js';

// All three versions side by side, west to east: version 1 where it is, then versions 2
// and 3, each `gap` inches east of the one before (see `twins` in js/houseBuilder.js).
// Each gets a label on the ground in front.
export default {
  ...v1,
  id: 'all-versions',
  versionLabel: 'Version 1',
  twins: [
    { config: v2, gap: 240 }, // 20′-0″ between houses
    { config: v3, gap: 240 },
  ],
  // looking at all three from the south
  views: { overview: { pos: [960, 800, 1660], target: [960, 50, 120] } },
};
