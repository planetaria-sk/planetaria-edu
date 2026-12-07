/**
 * The eyepiece views of the four regions of the night picture (SIM-014.11): a region's stars at
 * their offsets from its middle, the angles it is about, and what is known about the pair, each from
 * a source named in docs/models/sky-angles.md. A view is plain data in radians; the picture and the
 * words are made from it elsewhere.
 */
import { ARCMINUTE, ARCSECOND, DEGREE, separation } from '../physics/angles.js';
import { PARSEC } from '../physics/constants.js';
import { angleBetween, positionAngle } from '../physics/directions.js';
import {
  EYE_LIMIT,
  HAND,
  LYRAE_OUTER,
  MIZAR_ALCOR,
  MOON,
  PLEIADES,
  PLEIADES_PHOTO,
  STARS,
  WDS_LYRAE,
} from '../physics/sky-catalogue.js';
import { REGIONS } from './night-view.js';

/** @typedef {import('../physics/star-catalogue.js').Catalogue} Catalogue */

/** How many views a region has: the first, and the ones enlarged further. */
const LEVELS = Object.freeze({ bowl: 1, mizar: 2, pleiades: 1, lyrae: 1 });
/** @param {string} region */
export const levelsOf = (region) => LEVELS[/** @type {keyof typeof LEVELS} */ (region)] ?? 0;

const POLE = [0, 0, 1];
/** @param {{ ra: number, dec: number }} s */
const vec = (s) => [
  Math.cos(s.dec) * Math.cos(s.ra),
  Math.cos(s.dec) * Math.sin(s.ra),
  Math.sin(s.dec),
];

/** The middle of some directions, as a direction. @param {{ ra: number, dec: number }[]} list */
function middleOf(list) {
  const sum = list.map(vec).reduce((a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [0, 0, 0]);
  return { ra: Math.atan2(sum[1], sum[0]), dec: Math.asin(sum[2] / Math.hypot(...sum)) };
}

/**
 * @param {{ id: string, name?: string, ra: number, dec: number, magnitude: number }[]} members
 * @param {{ ra: number, dec: number }} centre
 */
function placed(members, centre) {
  const c = vec(centre);
  return members.map((m) => {
    const v = vec(m);
    const rho = angleBetween(c, v);
    const pa = rho < 1e-12 ? 0 : positionAngle(c, v, POLE);
    return {
      id: m.id,
      name: m.name ?? '',
      magnitude: m.magnitude,
      east: rho * Math.sin(pa),
      north: rho * Math.cos(pa),
    };
  });
}

/**
 * A star drawn as the close pair it is (owner, stage two): the members, their true gap and the
 * position angle of the second from the first, rad. The picture draws the pair at the true gap
 * where the scale allows and just touching where it does not, so that it is seen to be a pair.
 * @param {string} id
 * @param {{ ra: number, dec: number, magnitude: number }} a
 * @param {{ ra: number, dec: number, magnitude: number }} b
 * @param {boolean} labelMembers Whether each member is named, or the pair once.
 */
function pairOf(id, a, b, labelMembers) {
  return {
    id,
    members: [
      { id: 'a', magnitude: a.magnitude },
      { id: 'b', magnitude: b.magnitude },
    ],
    separation: separation(a, b),
    positionAngle: positionAngle(vec(a), vec(b), POLE),
    labelMembers,
  };
}

/**
 * The turn of the Pleiades picture, rad clockwise: the owner asked for 15 to 20 degrees; north
 * does not come to the top at a turn of about that size (it leans the same angle to the right of
 * up), so the picture is turned 17 degrees and says where north is.
 */
const PLEIADES_TURN = 17 * DEGREE;

/** How many times larger the round views show the close pairs of epsilon Lyrae. */
const LYRAE_ENLARGEMENT = 8;

/**
 * @param {{ catalogue: Catalogue, region: string, level?: number }} options
 */
export function regionView({ catalogue, region, level = 0 }) {
  if (!REGIONS.includes(region)) throw new RangeError(`unknown region "${region}"`);
  if (!Number.isInteger(level) || level < 0 || level >= levelsOf(region)) {
    throw new RangeError(`region ${region} has no level ${level}`);
  }
  const byName = (/** @type {string} */ name) => {
    const found = catalogue.byName.get(name);
    if (!found) throw new RangeError(`${name} is not in the catalogue`);
    return found;
  };
  const sepOf = (
    /** @type {{ ra: number, dec: number }} */ a,
    /** @type {{ ra: number, dec: number }} */ b,
  ) => separation(a, b);
  /** @type {{ id: string, name?: string, ra: number, dec: number, magnitude: number }[]} */
  let members = [];
  /** @type {{ id: string, value: number }[]} */
  let angles;
  /** @type {{ ra: number, dec: number }} */
  let centre;
  let scaleBar;
  /** @type {Record<string, any>} */
  const extra = { doubles: [], turn: 0, lift: 0 };
  /** @type {string[][]} */
  let lines = [];
  /** @type {string[][]} */
  let spans = [];
  /** @type {{ id: string, radius: number }[]} */
  let discs = [];

  if (region === 'bowl') {
    const ids = ['dubhe', 'merak', 'phecda', 'megrez'];
    members = ids.map((id) => ({ id, ...byName(id[0].toUpperCase() + id.slice(1)) }));
    centre = middleOf(members);
    angles = [
      ['megrez-dubhe', 'megrez', 'dubhe'],
      ['dubhe-merak', 'dubhe', 'merak'],
    ].map(([id, a, b]) => ({
      id,
      value: sepOf(
        /** @type {any} */ (members.find((m) => m.id === a)),
        /** @type {any} */ (members.find((m) => m.id === b)),
      ),
    }));
    lines = [['dubhe', 'merak', 'phecda', 'megrez', 'dubhe']];
    spans = [
      ['megrez', 'dubhe', 'megrez-dubhe'],
      ['dubhe', 'merak', 'dubhe-merak'],
    ];
    scaleBar = 5 * DEGREE;
    extra.hand = [
      { id: 'fist', angle: HAND.fist },
      { id: 'fingers', angle: HAND.threeFingers },
    ];
    extra.distances = {
      dubhe: (1000 / STARS.dubhe.parallax) * PARSEC,
      merak: (1000 / STARS.merak.parallax) * PARSEC,
    };
  } else if (region === 'mizar' && level === 0) {
    const mizar = byName('Mizar');
    const alcor = byName('Alcor');
    members = [
      { id: 'mizar', ...mizar },
      { id: 'alcor', ...alcor },
    ];
    centre = middleOf(members);
    angles = [{ id: 'mizar-alcor', value: sepOf(mizar, alcor) }];
    spans = [['mizar', 'alcor', 'mizar-alcor']];
    extra.doubles = [pairOf('mizar', STARS.mizarA, STARS.mizarB, true)];
    scaleBar = 5 * ARCMINUTE;
    extra.eyeLimit = EYE_LIMIT;
    extra.apart = { value: MIZAR_ALCOR.apart * PARSEC, error: MIZAR_ALCOR.error * PARSEC };
  } else if (region === 'mizar') {
    members = [
      { id: 'a', ...STARS.mizarA },
      { id: 'b', ...STARS.mizarB },
    ];
    centre = middleOf(members);
    angles = [{ id: 'mizar-ab', value: sepOf(STARS.mizarA, STARS.mizarB) }];
    spans = [['a', 'b', 'mizar-ab']];
    scaleBar = 10 * ARCSECOND;
    extra.epoch = 1991.25;
    extra.parallax = STARS.mizarA.parallax;
  } else if (region === 'pleiades') {
    const centreOf = { ra: PLEIADES.ra, dec: PLEIADES.dec };
    members = catalogue.stars
      .filter((s) => s.magnitude <= 6 && sepOf(s, centreOf) <= PLEIADES.extent / 2)
      .map((s) => ({ id: `s${s.hip || s.hr}`, ...s }));
    centre = centreOf;
    angles = [
      { id: 'extent', value: PLEIADES.extent },
      { id: 'moon', value: MOON.published.arcsec * ARCSECOND },
    ];
    discs = [
      { id: 'extent', radius: PLEIADES.extent / 2 },
      { id: 'moon', radius: (MOON.published.arcsec * ARCSECOND) / 2 },
    ];
    scaleBar = DEGREE;
    // The sky turned and moved up, the ring of the cluster whole.
    extra.turn = PLEIADES_TURN;
    extra.lift = (PLEIADES_PHOTO.original.height * PLEIADES_PHOTO.arcsecPerPixel * ARCSECOND) / 4;
  } else {
    // epsilon Lyrae: the only region left (the region was checked against LEVELS above)
    const one = catalogue.byHip.get(91919);
    const two = catalogue.byHip.get(91926);
    if (!one || !two) throw new RangeError('epsilon Lyrae is not in the catalogue');
    members = [
      { id: 'epsilon1', ...one },
      { id: 'epsilon2', ...two },
    ];
    centre = middleOf(members);
    angles = [
      { id: 'wide', value: sepOf(one, two) },
      { id: 'ab', value: sepOf(STARS.lyraeA, STARS.lyraeB) },
      { id: 'cd', value: sepOf(STARS.lyraeC, STARS.lyraeD) },
    ];
    spans = [['epsilon1', 'epsilon2', 'wide']];
    extra.doubles = [
      pairOf('epsilon1', STARS.lyraeA, STARS.lyraeB, false),
      pairOf('epsilon2', STARS.lyraeC, STARS.lyraeD, false),
    ];
    // Each star has a round view of its close pair, this many times larger.
    extra.enlargement = LYRAE_ENLARGEMENT;
    extra.epoch = 1991.25;
    extra.published = {
      year: WDS_LYRAE.year,
      ab: WDS_LYRAE.ab * ARCSECOND,
      cd: WDS_LYRAE.cd * ARCSECOND,
    };
    scaleBar = 60 * ARCSECOND;
    extra.bound = {
      period: LYRAE_OUTER.period,
      parallaxes: [STARS.lyrae1.parallax, STARS.lyrae2.parallax],
      errors: [...LYRAE_OUTER.errors],
    };
  }

  const stars = placed(members, centre);
  const reach = Math.max(
    ...stars.map((s) => Math.hypot(s.east, s.north)),
    ...discs.map((d) => d.radius),
  );
  return {
    region,
    level,
    levels: levelsOf(region),
    centre,
    // The Pleiades fill the picture with their photograph: the ring of the cluster, lifted.
    field: region === 'pleiades' ? (reach + extra.lift) * 1.04 : reach * 1.3,
    scaleBar: { angle: scaleBar },
    angles,
    stars,
    lines,
    spans,
    discs,
    ...extra,
  };
}
