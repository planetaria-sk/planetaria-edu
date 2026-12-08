/**
 * The pictures of the objects of SIM-022 (SIM-022.6): a real photograph with a licence
 * verified on the source's own page (a drawing, which the page labels as one, only where none exists;
 * `shows` marks a picture whose credit names in a few words what it shows).
 * Every entry has a record in assets/registry/ (`ladder-<id>.json`) with the page and the terms.
 * The files are reduced copies of 192 x 192 pixels, a few kilobytes each.
 */

/** @typedef {{ file: string, kind: 'photo' | 'drawing', credit: string, page: string, licence: string, shows?: boolean }} Picture */

/** @type {Readonly<Record<string, Readonly<Picture>>>} */
export const PICTURES = Object.freeze({
  moon: Object.freeze({
    file: 'ladder-moon.jpg',
    kind: 'photo',
    credit: 'NASA/JPL/USGS',
    page: 'https://www.jpl.nasa.gov/images/pia00302-nearside-of-earths-moon-as-seen-by-the-clementine-spacecraft',
    licence: 'JPL Image Use Policy',
    shows: true,
  }),
  sun: Object.freeze({
    file: 'ladder-sun.jpg',
    kind: 'photo',
    credit: 'NASA/SDO',
    page: 'https://www.nasa.gov/image-article/suns-quiet-corona/',
    licence: 'NASA Images and Media Usage Guidelines',
    shows: true,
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
    shows: true,
  }),
  quasar3c273: Object.freeze({
    file: 'ladder-quasar3c273.jpg',
    kind: 'photo',
    credit:
      'NASA, M. Clampin (STScI), H. Ford (JHU), G. Illingworth (UCO/Lick Observatory), J. Krist (STScI), D. Ardila (JHU), D. Golimowski (JHU), the ACS Science Team, J. Bahcall (IAS) and ESA',
    page: 'https://esahubble.org/images/opo0303a/',
    licence: 'Creative Commons Attribution 4.0 International',
    shows: true,
  }),
  jades: Object.freeze({
    file: 'ladder-jades.jpg',
    kind: 'photo',
    credit:
      'NASA, ESA, CSA, STScI, B. Robertson (UC Santa Cruz), B. Johnson (CfA), S. Tacchella (Cambridge), P. Cargile (CfA)',
    page: 'https://esawebb.org/images/jades4/',
    licence: 'Creative Commons Attribution 4.0 International',
    shows: true,
  }),
  delcep: Object.freeze({
    file: 'ladder-delcep.jpg',
    kind: 'photo',
    credit: 'NASA/JPL-Caltech/M. Marengo (Iowa State)',
    page: 'https://www.spitzer.caltech.edu/image/ssc2011-01a-standard-candle-in-the-wind',
    licence: 'Spitzer Image Use Policy',
    shows: true,
  }),
  tuc47: Object.freeze({
    file: 'ladder-tuc47.jpg',
    kind: 'photo',
    credit: 'ESO',
    page: 'https://eso.org/public/images/eso0620a/',
    licence: 'Creative Commons Attribution 4.0 International',
    shows: true,
  }),
  lmc: Object.freeze({
    file: 'ladder-lmc.jpg',
    kind: 'photo',
    credit: 'ESO/VMC Survey',
    page: 'https://eso.org/public/images/eso1914a/',
    licence: 'Creative Commons Attribution 4.0 International',
    shows: true,
  }),
  andromeda: Object.freeze({
    file: 'ladder-andromeda.jpg',
    kind: 'photo',
    credit: 'Astrobond',
    page: 'https://commons.wikimedia.org/wiki/File:Andromeda_Galaxy_M31.jpg',
    licence: 'Creative Commons Attribution-ShareAlike 4.0 International',
    shows: true,
  }),
  virgo: Object.freeze({
    file: 'ladder-virgo.jpg',
    kind: 'photo',
    credit: 'Chris Mihos (Case Western Reserve University)/ESO',
    page: 'https://eso.org/public/images/eso1525a/',
    licence: 'Creative Commons Attribution 4.0 International',
    shows: true,
  }),
  coma: Object.freeze({
    file: 'ladder-coma.jpg',
    kind: 'photo',
    credit: 'Taavi Niittee/Tõrva Astronoomiaklubi',
    page: 'https://commons.wikimedia.org/wiki/File:Coma_cluster_from_Estonia.jpg',
    licence: 'Creative Commons Attribution 4.0 International',
    shows: true,
  }),
  bullet: Object.freeze({
    file: 'ladder-bullet.jpg',
    kind: 'photo',
    credit:
      'NASA, ESA, CSA, STScI, J. Jee (Yonsei University, UC Davis), S. Cha (Yonsei University), K. Finner (Caltech/IPAC)',
    page: 'https://esawebb.org/images/bullet-cluster/',
    licence: 'Creative Commons Attribution 4.0 International',
    shows: true,
  }),
  sn1997ff: Object.freeze({
    file: 'ladder-sn1997ff.jpg',
    kind: 'photo',
    credit: 'NASA/ESA, Adam Riess (Space Telescope Science Institute, Baltimore, MD)',
    page: 'https://esahubble.org/images/opo0109b/',
    licence: 'Creative Commons Attribution 4.0 International',
    shows: true,
  }),
  venus: Object.freeze({
    file: 'ladder-venus.jpg',
    kind: 'photo',
    credit: 'NASA/JPL',
    page: 'https://science.nasa.gov/photojournal/venus-computer-simulated-global-view-centered-at-180-degrees-east-longitude',
    licence: 'JPL Image Use Policy',
    shows: true,
  }),
  polaris: Object.freeze({
    file: 'ladder-polaris.jpg',
    kind: 'photo',
    credit: 'NASA, ESA, N. Evans (Harvard-Smithsonian CfA), and H. Bond (STScI)',
    page: 'https://esahubble.org/images/opo0602d/',
    licence: 'Creative Commons Attribution 4.0 International',
    shows: true,
  }),
  vega: Object.freeze({
    file: 'ladder-vega.jpg',
    kind: 'photo',
    credit: 'Chuck Ayoub',
    page: 'https://commons.wikimedia.org/wiki/File:Star-Vega.png',
    licence: 'Creative Commons Zero 1.0 Universal',
    shows: true,
  }),
  abell370: Object.freeze({
    file: 'ladder-abell370.jpg',
    kind: 'photo',
    credit: 'NASA, ESA/Hubble, HST Frontier Fields',
    page: 'https://esahubble.org/images/heic1711a/',
    licence: 'Creative Commons Attribution 4.0 International',
    shows: true,
  }),
  sn1997cj: Object.freeze({
    file: 'ladder-sn1997cj.jpg',
    kind: 'photo',
    credit:
      'Peter Garnavich, Harvard-Smithsonian Center for Astrophysics, the High-z Supernova Search Team, and NASA/ESA',
    page: 'https://esahubble.org/images/opo9802a/',
    licence: 'Creative Commons Attribution 4.0 International',
    shows: true,
  }),
  cmb: Object.freeze({
    file: 'ladder-cmb.jpg',
    kind: 'photo',
    credit: 'ESA and the Planck Collaboration',
    page: 'https://commons.wikimedia.org/wiki/File:Cosmic_Microwave_Background_(CMB).jpeg',
    licence: 'Creative Commons Attribution 4.0 International',
    shows: true,
  }),
  'drawing-star': Object.freeze({
    file: 'ladder-drawing-star.svg',
    kind: 'drawing',
    credit: 'Planetaria.sk',
    page: '',
    licence: 'CC0',
  }),
});
