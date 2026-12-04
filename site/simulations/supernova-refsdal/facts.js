// The real event: the values of the facts panel, where each fact comes from, and the one
// authentic image. Nothing here comes from the animation. Each source was opened on the date
// below.

export const OPENED = Object.freeze({ year: 2026, month: 12, day: 4 });

export const VALUES = Object.freeze({
  /** The images in which the four images of the cross were first detected. */
  found: Object.freeze({ year: 2014, month: 11, day: 10 }),
  /** Calculated, never observed: when an earlier image appeared. */
  earlier: Object.freeze({ from: 1994, to: 2004 }),
  /** The observation in which the fifth image was first seen. */
  fifth: Object.freeze({ year: 2015, month: 12, day: 11 }),
  /** Measured delay of the fifth image after one image of the cross: 376.0 +5.6 -5.5 days. */
  delayDays: 376,
  delayErrorDays: 6,
});

export const SOURCES = Object.freeze([
  { id: 'kelly2015', url: 'https://arxiv.org/abs/1411.6009' },
  { id: 'kelly2016', url: 'https://arxiv.org/abs/1512.04654' },
  { id: 'treu', url: 'https://arxiv.org/abs/1510.05750' },
  { id: 'rodney', url: 'https://arxiv.org/abs/1512.05734' },
  { id: 'kelly2023', url: 'https://doi.org/10.3847/1538-4357/ac4ccb' },
  { id: 'heic1525', url: 'https://esahubble.org/news/heic1525/' },
  { id: 'heic1505', url: 'https://esahubble.org/news/heic1505/' },
]);

export const FACTS = Object.freeze([
  { id: 'lens', sources: ['kelly2016', 'heic1525'] },
  { id: 'galaxy', sources: ['kelly2015'] },
  { id: 'found', sources: ['kelly2015'] },
  { id: 'earlier', sources: ['treu', 'heic1525'] },
  { id: 'predicted', sources: ['treu'] },
  { id: 'fifth', sources: ['kelly2016'] },
  { id: 'delay', sources: ['kelly2023'] },
  { id: 'order', sources: ['rodney', 'kelly2023'] },
  { id: 'name', sources: ['heic1525', 'heic1505'] },
]);

/** Registered in assets/registry/; the credit is the one its page requires, unaltered. */
export const IMAGE = Object.freeze({
  file: '../../assets/images/esahubble-heic1525a.jpg',
  page: 'https://esahubble.org/images/heic1525a/',
  credit: 'NASA & ESA and P. Kelly (University of California, Berkeley)',
  licence: 'https://creativecommons.org/licenses/by/4.0/',
});
