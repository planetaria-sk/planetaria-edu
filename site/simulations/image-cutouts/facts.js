// The picture of the page and the cited figures of its explanation. The sentence each figure
// rests on is recorded in the contract of the epic. No position, box or count of an object is
// here: those are computed from the picture. Each source was opened on the date below.

export const OPENED = Object.freeze({ year: 2026, month: 12, day: 4 });

export const VALUES = Object.freeze({
  /** Galaxies in the view of the whole deep field, "nearly". */
  galaxies: 10000,
  /** Exposures the image required, and their total time in days. */
  exposures: 800,
  days: 11.3,
  /** Galaxy Zoo: participants ("about") and individual classifications ("more than"). */
  participants: 100000,
  classifications: 40000000,
  /** AnomalyMatch: cut-outs searched ("nearly") and anomalies confirmed ("more than"). */
  cutouts: 100000000,
  anomalies: 1300,
});

export const SOURCES = Object.freeze([
  { id: 'heic0406a', url: 'https://esahubble.org/images/heic0406a/' },
  { id: 'galaxyzoo', url: 'https://arxiv.org/abs/0804.4483' },
  { id: 'heic2603', url: 'https://esahubble.org/news/heic2603/' },
]);

/** Registered in assets/registry/; the credit is the one its page requires, unaltered. */
export const IMAGE = Object.freeze({
  file: '../../assets/images/esahubble-heic0406a.jpg',
  width: 1280,
  height: 1280,
  page: 'https://esahubble.org/images/heic0406a/',
  credit: 'NASA, ESA, and S. Beckwith (STScI) and the HUDF Team',
  licence: 'https://creativecommons.org/licenses/by/4.0/',
});
