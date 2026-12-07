/**
 * The night view of SIM-014 (part 2): the same landscape under the night sky, facing north. A
 * state is plain data. Since the owner's review of stage three the figures are flat charts, not
 * projected through the dome (SIM-014.4): each figure is its own chart from catalogue positions,
 * so its shape is true, and all of them share one scale on the picture, the Pleiades three times
 * larger. The two Dippers are one chart, Polaris at its origin, turned so that the line from Dubhe
 * to Polaris leans as it does on the real sky at the hour of the picture; Lyra and the Pleiades
 * are charts with north up and east to the left. Where the figures stand on the dome is the
 * page's illustration (the renderer places them, as the approved sketch does).
 */
import { angleBetween, vectorOf } from '../physics/directions.js';
import { DEGREE } from '../physics/angles.js';
import { starHorizontal, zenithAngleOf } from '../physics/night-sky.js';
import { chartOffsets } from '../physics/sky-chart.js';
import { FIGURES } from '../physics/sky-figures.js';
import { timeOfDate } from './calendar.js';
import { SITE } from './day-view.js';

/** @typedef {import('../physics/star-catalogue.js').Catalogue} Catalogue */

/** The direction faced: north. */
export const NIGHT_FACING = 0;

/**
 * The same date as the day picture, 23 September 2026, later that night: 20:06 universal time
 * (22:06 Central European Summer Time), the Sun 31 degrees below the horizon. Found by trying
 * every minute from 17:00 universal time to midnight: at this one the line from Dubhe to Polaris
 * leans 17.03 degrees from the vertical on the real sky, which is the 17 degrees of the sketch
 * approved by the owner (2026-12-06). Seconds from J2000.
 */
export const NIGHT_TIME = timeOfDate(2026, 9, 23) + (20 + 6 / 60) * 3600;

export const REGIONS = Object.freeze(['bowl', 'mizar', 'pleiades', 'lyrae']);

/** The Pleiades are drawn this many times larger than the other figures. */
export const PLEIADES_SCALE = 3;
/** The eight named stars of the cluster drawn on the dome, brightest first. */
export const PLEIADES_NAMES = Object.freeze([
  'Alcyone',
  'Atlas',
  'Electra',
  'Maia',
  'Merope',
  'Taygeta',
  'Pleione',
  'Celaeno',
]);
/**
 * How far from Mizar Alcor is drawn, rad: 0.9 degrees, the distance of the sketch, so that the
 * pair can be seen. Their true gap is 11.8 arcminutes; the direction is the true one.
 */
export const ALCOR_DRAWN = 0.9 * DEGREE;
/** Half the gap between the two dots that stand for epsilon Lyrae, degrees: drawn, not true. */
export const EPSILON_HALF_GAP = 0.175;

const HIP = Object.freeze({
  polaris: 11767,
  dubhe: 54061,
  merak: 53910,
  phecda: 58001,
  megrez: 59774,
  alioth: 62956,
  mizar: 65378,
  alkaid: 67301,
  alcor: 65477,
  vega: 91262,
  zeta: 91971,
  beta: 92420,
  gamma: 93194,
  delta: 92791,
  epsilon1: 91919,
  epsilon2: 91926,
});
const LYRA_NAMES = Object.freeze(
  Object.fromEntries(Object.entries(HIP).map(([name, hip]) => [hip, name])),
);

/**
 * @param {{ catalogue: Catalogue, region?: string | null }} options
 */
export function nightState({ catalogue, region = null }) {
  if (region !== null && !REGIONS.includes(region)) {
    throw new RangeError(`unknown region "${region}"`);
  }
  /** @param {number} hip */
  const star = (hip) => {
    const found = catalogue.byHip.get(hip);
    if (!found) throw new RangeError(`HIP ${hip} is not in the catalogue`);
    return found;
  };
  /** @param {number} hip */
  const here = (hip) => starHorizontal(star(hip), NIGHT_TIME, SITE);
  const direction = (/** @type {keyof typeof HIP} */ id) => here(HIP[id]);
  const separation = (
    /** @type {import('../physics/dome.js').Horizontal} */ a,
    /** @type {import('../physics/dome.js').Horizontal} */ b,
  ) => angleBetween(vectorOf(a), vectorOf(b));

  const lean = zenithAngleOf(direction('dubhe'), direction('polaris'));

  // The two Dippers, one chart about Dubhe (so that the distance of every star from Dubhe, the
  // pointer, is its true angle), north up and east to the left as on every chart of the sky seen
  // from inside, then turned clockwise by the angle at which the line from Dubhe to Polaris leans,
  // and moved so that Polaris is at the origin.
  const dipperHips = [...new Set([...FIGURES.UMa.slice(0, 2).flat(), ...FIGURES.UMi.flat()])];
  const dubhe = star(HIP.dubhe);
  const offsets = chartOffsets(dubhe, [...dipperHips.map((hip) => star(hip)), star(HIP.alcor)]);
  const flat = (/** @type {{ east: number, north: number }} */ o) => ({
    x: -o.east + 0,
    y: o.north + 0,
  });
  const inDegrees = (/** @type {{ x: number, y: number }} */ p) => ({
    x: p.x / DEGREE + 0,
    y: p.y / DEGREE + 0,
  });
  const raw = offsets.map(flat);
  const polarisRaw = raw[dipperHips.indexOf(HIP.polaris)];
  const turn = lean - Math.atan2(polarisRaw.x, polarisRaw.y);
  /** @param {{ x: number, y: number }} p */
  const onChart = (p) => ({
    x: ((p.x - polarisRaw.x) * Math.cos(turn) + (p.y - polarisRaw.y) * Math.sin(turn)) / DEGREE + 0,
    y:
      (-(p.x - polarisRaw.x) * Math.sin(turn) + (p.y - polarisRaw.y) * Math.cos(turn)) / DEGREE + 0,
  });
  const dipperAt = new Map(dipperHips.map((hip, i) => [hip, onChart(raw[i])]));
  const dipperStar = (/** @type {number} */ hip) =>
    /** @type {{ x: number, y: number }} */ (dipperAt.get(hip));
  // Alcor: along its true direction from Mizar, at the distance of the sketch.
  const trueMizar = dipperStar(HIP.mizar);
  const trueAlcor = onChart(raw[dipperHips.length]);
  const away = Math.atan2(trueAlcor.x - trueMizar.x, trueAlcor.y - trueMizar.y);
  const alcor = {
    x: trueMizar.x + (ALCOR_DRAWN / DEGREE) * Math.sin(away),
    y: trueMizar.y + (ALCOR_DRAWN / DEGREE) * Math.cos(away),
  };
  const dipper = {
    stars: [
      ...dipperHips.map((hip) => ({
        id: LYRA_NAMES[hip] ?? `hip${hip}`,
        hip,
        magnitude: star(hip).magnitude,
        ...dipperStar(hip),
      })),
      { id: 'alcor', hip: HIP.alcor, magnitude: star(HIP.alcor).magnitude, ...alcor },
    ],
    chains: {
      big: FIGURES.UMa.slice(0, 2).map((chain) => chain.map(dipperStar)),
      little: FIGURES.UMi.map((chain) => chain.map(dipperStar)),
    },
  };

  // Lyra: north up, east to the left, Vega at the origin; epsilon drawn as two dots side by side.
  const lyraHips = [...new Set(FIGURES.Lyr.flat())].filter((hip) => hip !== HIP.epsilon2);
  const vega = star(HIP.vega);
  const lyraOffsets = chartOffsets(vega, [
    ...lyraHips.map((hip) => star(hip)),
    star(HIP.epsilon1),
    star(HIP.epsilon2),
  ]);
  const lyraAt = new Map(lyraHips.map((hip, i) => [hip, inDegrees(flat(lyraOffsets[i]))]));
  const eps1 = inDegrees(flat(lyraOffsets[lyraHips.length]));
  const eps2 = inDegrees(flat(lyraOffsets[lyraHips.length + 1]));
  const epsilon = { x: (eps1.x + eps2.x) / 2, y: (eps1.y + eps2.y) / 2 };
  const lyraPoint = (/** @type {number} */ hip) =>
    hip === HIP.epsilon2 ? epsilon : /** @type {{ x: number, y: number }} */ (lyraAt.get(hip));
  const lyra = {
    stars: lyraHips.map((hip) => ({
      id: LYRA_NAMES[hip] ?? `hip${hip}`,
      hip,
      magnitude: star(hip).magnitude,
      ...lyraPoint(hip),
    })),
    epsilon: {
      ...epsilon,
      dots: [
        { x: epsilon.x - EPSILON_HALF_GAP, y: epsilon.y },
        { x: epsilon.x + EPSILON_HALF_GAP, y: epsilon.y },
      ],
    },
    chains: FIGURES.Lyr.map((chain) => chain.map(lyraPoint)),
  };

  // The Pleiades: north up, east to the left, Alcyone at the origin; the scale is the renderer's.
  const alcyone = /** @type {NonNullable<ReturnType<typeof catalogue.byName.get>>} */ (
    catalogue.byName.get('Alcyone')
  );
  const members = PLEIADES_NAMES.map((name) => {
    const found = catalogue.byName.get(name);
    if (!found) throw new RangeError(`${name} is not in the catalogue`);
    return found;
  });
  const pleiadesOffsets = chartOffsets(alcyone, members);
  const pleiades = {
    stars: members.map((m, i) => ({
      id: PLEIADES_NAMES[i],
      magnitude: m.magnitude,
      ...inDegrees(flat(pleiadesOffsets[i])),
    })),
  };

  const measures = [
    ['megrez-dubhe', 'megrez', 'dubhe'],
    ['dubhe-merak', 'dubhe', 'merak'],
    ['mizar-alcor', 'mizar', 'alcor'],
  ].map(([id, a, b]) => ({
    id,
    separation: separation(
      direction(/** @type {keyof typeof HIP} */ (a)),
      direction(/** @type {keyof typeof HIP} */ (b)),
    ),
  }));
  const pointer = {
    ratio:
      separation(direction('dubhe'), direction('polaris')) /
      separation(direction('merak'), direction('dubhe')),
    lean,
  };

  return {
    step: 'night',
    number: 1,
    phase: 0,
    theme: /** @type {const} */ ('night'),
    facing: NIGHT_FACING,
    time: NIGHT_TIME,
    angles: [],
    marks: [],
    bodies: [],
    path: [],
    row: [],
    composed: false,
    region,
    night: {
      polarisAltitude: direction('polaris').altitude,
      // The celestial pole: due north, as high as the latitude; Polaris stands near it, not on it.
      pole: {
        altitude: SITE.latitude,
        polarisFromPole: separation(direction('polaris'), { azimuth: 0, altitude: SITE.latitude }),
      },
      chart: { dipper, lyra, pleiades },
      groups: { pleiades: { scale: PLEIADES_SCALE } },
      measures,
      pointer,
      regions: REGIONS.map((id) => ({ id })),
    },
  };
}
