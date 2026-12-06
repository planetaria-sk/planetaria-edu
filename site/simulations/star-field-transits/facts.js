// The cited facts of the page on transits in a star field (SIM-016), where each comes from, and
// the one authentic image. Nothing here comes from the illustration. Each source was opened on
// the date below; the sentences each figure rests on are recorded in the contract of epic E2.9.

export const OPENED = Object.freeze({ year: 2026, month: 12, day: 4 });

/** The measured values of the cited sentences, as their sources give them. */
export const VALUES = Object.freeze({
  /** How much a planet like Jupiter dims a star like the Sun, percent: "about". */
  depthPercent: 1,
  /** The strip of sky the four cameras watch, degrees, and for how long, days. */
  stripWidth: 24,
  stripHeight: 90,
  sectorDays: 27,
  /** The length of the exposure of the first science image, minutes. */
  imageMinutes: 30,
});

export const SOURCES = Object.freeze([
  { id: 'image', url: 'https://science.nasa.gov/svs/nasas-tess-releases-first-science-image/' },
  {
    id: 'release',
    url: 'https://science.nasa.gov/missions/tess/first-light-tess-shares-first-science-image-in-hunt-to-find-new-worlds/',
  },
  { id: 'mission', url: 'https://tess.mit.edu/science/' },
  {
    id: 'patrol',
    url: 'https://science.nasa.gov/science-research/planetary-science/planet-patrollers-turn-in-144-imposter-planets/',
  },
  {
    id: 'depth',
    url: 'https://science.gsfc.nasa.gov/attic/eclipse2017.gsfc.nasa.gov/exploring-exoplanets.html',
  },
]);

export const FACTS = Object.freeze([
  { id: 'field', sources: ['mission'] },
  { id: 'candidates', sources: ['mission'] },
  { id: 'checked', sources: ['patrol'] },
]);

/** The sources of the sentence on other things that can pass for a planet. */
export const CONFIRM_SOURCES = ['patrol'];

/** Registered in assets/registry/; the credit is the one the page of the image gives. */
export const IMAGE = Object.freeze({
  file: '../../assets/images/nasa-tess-first-light-crop.png',
  page: 'https://science.nasa.gov/svs/nasas-tess-releases-first-science-image/',
  usage: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
  credit: 'NASA/MIT/TESS',
  sources: ['image', 'release'],
});
