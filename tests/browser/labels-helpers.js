// What the label switch tests need to know about each simulation. A new simulation is added
// here; tests/unit/policy/labels.test.js fails until it is.
import { tid } from './helpers.js';
import * as sim001 from './sim001-helpers.js';
import * as sim002 from './sim002-helpers.js';
import * as sim003 from './sim003-helpers.js';
import * as sim004 from './sim004-helpers.js';
import * as sim005 from './sim005-helpers.js';
import * as sim006 from './sim006-helpers.js';
import * as sim007 from './sim007-helpers.js';
import * as sim008 from './sim008-helpers.js';
import * as sim009 from './sim009-helpers.js';
import * as sim010 from './sim010-helpers.js';
import * as sim011 from './sim011-helpers.js';
import * as sim012 from './sim012-helpers.js';
import * as sim014 from './sim014-helpers.js';
import * as sim013 from './sim013-helpers.js';
import * as sim015 from './sim015-helpers.js';
import * as sim016 from './sim016-helpers.js';
import * as sim022 from './sim022-helpers.js';

export const SIMS = [
  {
    name: 'SIM-001',
    slug: 'earth-mars-communication',
    global: 'sim001',
    open: sim001.openSim,
    /** What must stay visible without scrolling on the wide windows. */
    module: null,
    /** The control the switch follows in the keyboard order. */
    after: 'preset-farthest',
    /** Puts something of every kind on the stage. */
    busy: (page) => sim001.holdSignalAt(page, 0.5),
    frame: [{ time: sim001.CLEAR, sunEffects: true, send: true }, 37],
  },
  {
    name: 'SIM-002',
    slug: 'hohmann-transfer',
    global: 'sim002',
    open: sim002.openSim,
    module: [
      'title',
      'kind',
      'scale',
      'stage',
      'playback',
      'launch',
      'panel',
      'comparison',
      'timescales',
    ],
    after: 'launch',
    busy: (page) => sim002.holdFlightAt(page, 100),
    frame: [{ time: sim002.INSIDE, launch: true }, 600],
  },
  {
    name: 'SIM-003',
    slug: 'kepler-second-law',
    global: 'sim003',
    open: sim003.openSim,
    module: [
      'title',
      'kind',
      'scale',
      'orbit',
      'stage',
      'playback',
      'params',
      'panel',
      'comparison',
      'timescale',
    ],
    after: 'interval',
    busy: (page) => sim003.scrubTo(page, 0.8 * sim003.PERIOD),
    frame: [{ eccentricity: 0.5, intervalDays: 60, daysPerSecond: 20 }, 840],
  },
  {
    name: 'SIM-004',
    slug: 'newton-cannon',
    global: 'sim004',
    open: sim004.openSim,
    module: sim004.MODULE,
    after: 'preset-thirteenKm',
    busy: async (page) => {
      await sim004.fireAll(page, 'circular');
      await sim004.scrubShare(page, 0.8);
    },
    frame: [{ preset: 'car', fired: ['tenKm'] }, 240],
  },
  {
    name: 'SIM-005',
    slug: 'planetary-transits',
    global: 'sim005',
    open: sim005.openSim,
    module: sim005.MODULE,
    /** Jupiter has no rings and no enlarged view, so the switch follows that of the time axis. */
    after: 'axis-switch',
    busy: (page) => sim005.scrubTo(page, 0.5),
    frame: [{ system: 'earth-moon' }, 120],
    /** The star and the planet; a moon, where there is one, makes a third. */
    atStart: 2,
  },
  {
    name: 'SIM-006',
    slug: 'supernova-refsdal',
    global: 'sim006',
    open: sim006.openSim,
    module: ['title', 'kind', 'statement', 'stage', 'playback'],
    after: 'scrub',
    busy: (page) => sim006.holdAt(page, 0.93),
    frame: [{ progress: 0.5 }, 480],
  },
  {
    name: 'SIM-007',
    slug: 'cepheids-and-distance',
    global: 'sim007',
    open: sim007.openSim,
    module: sim007.MODULE,
    after: 'scrub',
    busy: (page) => sim007.scrubTo(page, 43 * sim007.DAY),
    frame: [{ preset: 'tenfold', time: 20 * sim007.DAY }, 120],
  },
  {
    name: 'SIM-008',
    slug: 'gravitational-lens',
    global: 'sim008',
    open: sim008.openSim,
    module: sim008.MODULE,
    after: 'preset-cluster',
    busy: async (page) => {
      await sim008.choose(page, 'cluster');
      await sim008.place(page, 0.4);
      await page.evaluate(() => window.scrollTo(0, 0));
    },
    frame: [{ preset: 'star', time: 8 }, 120],
  },
  {
    name: 'SIM-009',
    slug: 'geocentric-heliocentric',
    global: 'sim009',
    open: sim009.openSim,
    module: sim009.MODULE,
    after: 'trace-switch',
    busy: (page) => sim009.scrubTo(page, 200 * sim009.DAY),
    frame: [{ offset: 100 * sim009.DAY, trace: true }, 120],
  },
  {
    name: 'SIM-010',
    slug: 'mars-retrograde-motion',
    global: 'sim010',
    open: sim010.openSim,
    module: sim010.MODULE,
    after: 'lines-switch',
    busy: (page) => sim010.scrubTo(page, 130 * sim010.DAY),
    frame: [{ offset: 100 * sim010.DAY, lines: true }, 120],
  },
  {
    name: 'SIM-011',
    slug: 'jupiter-moons',
    global: 'sim011',
    open: sim011.openSim,
    module: sim011.MODULE,
    after: 'names-switch',
    busy: (page) => sim011.scrubTo(page, 3 * sim011.DAY),
    frame: [{ offset: 2 * sim011.DAY, names: true }, 120],
  },
  {
    name: 'SIM-012',
    slug: 'galaxy-rotation-curves',
    global: 'sim012',
    open: sim012.openSim,
    module: sim012.MODULE,
    after: 'scrub',
    busy: (page) => sim012.scrubTo(page, 300 * sim012.MEGAYEAR),
    frame: [{ offset: 200 * sim012.MEGAYEAR, amount: 0.5 }, 120],
  },
  {
    name: 'SIM-013',
    slug: 'stellar-parallax',
    global: 'sim013',
    open: sim013.openSim,
    module: sim013.MODULE,
    after: 'all-limits',
    busy: async (page) => {
      await sim013.run(page, 'setSecond', true);
      await sim013.run(page, 'setMarks', true);
      await sim013.run(page, 'setTime', 1);
      await page.evaluate(() => window.scrollTo(0, 0));
    },
    frame: [{ preset: 'vega', time: 8 }, 120],
  },
  {
    name: 'SIM-014',
    slug: 'angles-on-the-sky',
    global: 'sim014',
    open: sim014.openSim,
    module: sim014.MODULE,
    after: 'reset',
    busy: async (page) => {
      await sim014.choose(page, 'phases');
      await page.evaluate(() => window.scrollTo(0, 0));
    },
    frame: [{ step: 'phases' }, 0],
    /** Nothing here is played: the next step stands in for starting. */
    start: 'next',
  },
  {
    name: 'SIM-015',
    slug: 'image-cutouts',
    global: 'sim015',
    open: sim015.openSim,
    module: ['title', 'kind', 'statement', 'stage', 'credit', 'controls', 'status', 'library'],
    after: 'reset',
    busy: (page) => sim015.toFilled(page),
    frame: [{ step: 'save' }, 100],
    /** The plain image has no label until the objects are marked. */
    atStart: 0,
    /** The button that sets something in motion; the playback pages have play. */
    start: 'find',
  },
  {
    name: 'SIM-016',
    slug: 'star-field-transits',
    global: 'sim016',
    open: sim016.openSim,
    module: sim016.MODULE,
    after: 'scrub',
    busy: (page) => sim016.holdAt(page, 150),
    frame: [{ time: 150 }, 0],
    /** No star is marked until it dims. */
    atStart: 0,
    start: 'play-toggle',
  },
  {
    name: 'SIM-022',
    slug: 'cosmic-distance-ladder',
    global: 'sim022',
    open: sim022.openSim,
    module: sim022.MODULE,
    after: 'reset',
    busy: async (page) => {
      await sim022.choose(page, 'virgo');
      await sim022.settle(page);
      await page.evaluate(() => window.scrollTo(0, 0));
    },
    frame: [{ object: 'virgo' }, 0],
    /** Nothing here is played: going to another step stands in for starting. */
    start: 'step-errors',
  },
];

export const labelsSwitch = (page) => tid(page, 'labels-switch');

/** How many labels of the stage a learner can see. */
export const shownLabels = (page) =>
  page
    .locator('.body-label')
    .evaluateAll(
      (labels) => labels.filter((e) => e.checkVisibility({ visibilityProperty: true })).length,
    );
