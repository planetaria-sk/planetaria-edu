/**
 * The pictures of the objects of SIM-022 (SIM-022.6): a real photograph where one exists with a
 * licence verified on the source's own page, otherwise a drawing, which the page labels as one.
 * Every entry has a record in assets/registry/ (`ladder-<id>.json`) with the page and the terms.
 * The files are reduced copies of 192 x 192 pixels, a few kilobytes each.
 */

/** @typedef {{ file: string, kind: 'photo' | 'drawing', credit: string, page: string, licence: string }} Picture */

/** @type {Readonly<Record<string, Readonly<Picture>>>} */
export const PICTURES = Object.freeze({
  moon: Object.freeze({
    file: 'ladder-moon.jpg',
    kind: 'photo',
    credit: 'NASA/JPL/USGS',
    page: 'https://www.jpl.nasa.gov/images/pia00302-nearside-of-earths-moon-as-seen-by-the-clementine-spacecraft',
    licence: 'JPL Image Use Policy',
  }),
  sun: Object.freeze({
    file: 'ladder-sun.jpg',
    kind: 'photo',
    credit: 'NASA/SDO',
    page: 'https://www.nasa.gov/image-article/suns-quiet-corona/',
    licence: 'NASA Images and Media Usage Guidelines',
  }),
  saturn: Object.freeze({
    file: 'ladder-saturn.jpg',
    kind: 'photo',
    credit: 'NASA/JPL/Space Science Institute',
    page: 'https://www.jpl.nasa.gov/images/pia11141-saturn-four-years-on/',
    licence: 'JPL Image Use Policy',
  }),
  proxima: Object.freeze({
    file: 'ladder-proxima.jpg',
    kind: 'photo',
    credit: 'ESA/Hubble & NASA',
    page: 'https://esahubble.org/images/potw1343a/',
    licence: 'Creative Commons Attribution 4.0 International',
  }),
  betelgeuse: Object.freeze({
    file: 'ladder-betelgeuse.jpg',
    kind: 'photo',
    credit: "ALMA (ESO/NAOJ/NRAO)/E. O'Gorman/P. Kervella",
    page: 'https://eso.org/public/images/potw1726a/',
    licence: 'Creative Commons Attribution 4.0 International',
  }),
  m101: Object.freeze({
    file: 'ladder-m101.jpg',
    kind: 'photo',
    credit: 'European Space Agency & NASA',
    page: 'https://esahubble.org/images/heic0602a/',
    licence: 'Creative Commons Attribution 4.0 International',
  }),
  sn1994d: Object.freeze({
    file: 'ladder-sn1994d.jpg',
    kind: 'photo',
    credit: 'NASA/ESA, The Hubble Key Project Team and The High-Z Supernova Search Team',
    page: 'https://esahubble.org/images/opo9919i',
    licence: 'Creative Commons Attribution 4.0 International',
  }),
  quasar3c273: Object.freeze({
    file: 'ladder-quasar3c273.jpg',
    kind: 'photo',
    credit:
      'NASA, M. Clampin (STScI), H. Ford (JHU), G. Illingworth (UCO/Lick Observatory), J. Krist (STScI), D. Ardila (JHU), D. Golimowski (JHU), the ACS Science Team, J. Bahcall (IAS) and ESA',
    page: 'https://esahubble.org/images/opo0303a/',
    licence: 'Creative Commons Attribution 4.0 International',
  }),
  jades: Object.freeze({
    file: 'ladder-jades.jpg',
    kind: 'photo',
    credit:
      'NASA, ESA, CSA, STScI, B. Robertson (UC Santa Cruz), B. Johnson (CfA), S. Tacchella (Cambridge), P. Cargile (CfA)',
    page: 'https://esawebb.org/images/jades4/',
    licence: 'Creative Commons Attribution 4.0 International',
  }),
  'drawing-star': Object.freeze({
    file: 'ladder-drawing-star.svg',
    kind: 'drawing',
    credit: 'Planetaria.sk',
    page: '',
    licence: 'CC0',
  }),
  'drawing-globular': Object.freeze({
    file: 'ladder-drawing-globular.svg',
    kind: 'drawing',
    credit: 'Planetaria.sk',
    page: '',
    licence: 'CC0',
  }),
  'drawing-irregular': Object.freeze({
    file: 'ladder-drawing-irregular.svg',
    kind: 'drawing',
    credit: 'Planetaria.sk',
    page: '',
    licence: 'CC0',
  }),
  'drawing-spiral': Object.freeze({
    file: 'ladder-drawing-spiral.svg',
    kind: 'drawing',
    credit: 'Planetaria.sk',
    page: '',
    licence: 'CC0',
  }),
  'drawing-cluster': Object.freeze({
    file: 'ladder-drawing-cluster.svg',
    kind: 'drawing',
    credit: 'Planetaria.sk',
    page: '',
    licence: 'CC0',
  }),
  'drawing-supernova': Object.freeze({
    file: 'ladder-drawing-supernova.svg',
    kind: 'drawing',
    credit: 'Planetaria.sk',
    page: '',
    licence: 'CC0',
  }),
});
