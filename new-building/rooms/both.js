import v1 from './building.js';
import v2 from './building2.js';
import v3 from './building3.js';
import v4 from './building4.js';
import v5 from './building5.js';
import v6 from './building6.js';
import v7 from './building7.js';
import v8 from './building8.js';
import v9 from './building9.js';
import v10 from './building10.js';
import v11 from './building11.js';
import v12 from './building12.js';

// All the versions side by side, west to east: version 1 where it is, then versions 2
// to 12, each `gap` inches east of the one before (see `twins` in js/houseBuilder.js).
// Each gets a label on the ground in front.
export default {
  ...v1,
  id: 'all-versions',
  versionLabel: 'Version 1',
  twins: [
    { config: v2, gap: 240 }, // 20′-0″ between houses
    { config: v3, gap: 240 },
    { config: v4, gap: 240 },
    { config: v5, gap: 240 },
    { config: v6, gap: 240 },
    { config: v7, gap: 240 },
    { config: v8, gap: 240 },
    { config: v9, gap: 240 },
    { config: v10, gap: 240 },
    { config: v11, gap: 240 },
    { config: v12, gap: 240 },
  ],
  // looking at all twelve from the south
  views: { overview: { pos: [4200, 2950, 6000], target: [4200, 50, 120] } },
};
