/**
 * The figures of constellations of the page on angles (SIM-014): the page's own drawing, lines
 * between named stars. No published set of figures is copied. Each star is given by its number in
 * the Hipparcos Catalogue; its Bayer letter, in the comment, was matched to that number with the
 * cross index HD-DM-GC-HR-HIP-Bayer-Flamsteed, VizieR IV/27A, opened 2026-12-05.
 */

/** @type {Readonly<Record<string, readonly (readonly number[])[]>>} */
export const FIGURES = Object.freeze({
  UMa: [
    // alf bet gam del alf
    [54061, 53910, 58001, 59774, 54061],
    // del eps zet eta
    [59774, 62956, 65378, 67301],
    // gam chi psi mu
    [58001, 57399, 54539, 50801],
    // chi nu
    [57399, 55219],
    // bet ups the iot
    [53910, 48319, 46853, 44127],
    // alf ups
    [54061, 48319],
  ],
  UMi: [
    // alf del eps zet bet gam eta zet
    [11767, 85822, 82080, 77055, 72607, 75097, 79822, 77055],
  ],
  Dra: [
    // lam kap alf iot the eta zet del eps
    [56211, 61281, 68756, 75458, 78527, 80331, 83895, 94376, 97433],
    // del ksi nu bet gam ksi
    [94376, 87585, 85829, 85670, 87833, 87585],
    // zet chi
    [83895, 89937],
  ],
  Boo: [
    // alf eps del bet gam rho alf
    [69673, 72105, 74666, 73555, 71075, 71053, 69673],
    // alf eta
    [69673, 67927],
    // alf zet
    [69673, 71795],
  ],
  CVn: [
    // alf bet
    [63125, 61317],
  ],
  Leo: [
    // alf eta gam zet mu eps
    [49669, 49583, 50583, 50335, 48455, 47908],
    // gam del bet the alf
    [50583, 54872, 57632, 54879, 49669],
    // the del
    [54879, 54872],
  ],
  Ori: [
    // alf zet kap
    [27989, 26727, 27366],
    // bet del gam alf
    [24436, 25930, 25336, 27989],
    // del eps zet
    [25930, 26311, 26727],
    // bet del
    [24436, 25930],
    // alf lam gam
    [27989, 26207, 25336],
  ],
  Tau: [
    // bet eps del gam alf zet
    [25428, 20889, 20455, 20205, 21421, 26451],
    // gam lam
    [20205, 18724],
  ],
  Gem: [
    // alf tau eps mu eta
    [36850, 34693, 32246, 30343, 29655],
    // bet del zet gam
    [37826, 35550, 34088, 31681],
    // alf bet
    [36850, 37826],
    // tau del
    [34693, 35550],
  ],
  CMa: [
    // alf bet
    [32349, 30324],
    // alf del eps
    [32349, 34444, 33579],
    // del eta
    [34444, 35904],
    // alf the
    [32349, 33160],
  ],
  CMi: [
    // alf bet
    [37279, 36188],
  ],
  Aur: [
    // alf bet the
    [24608, 28360, 28380],
    // alf eps iot
    [24608, 23416, 23015],
  ],
  Per: [
    // eta gam alf del eps zet
    [13268, 14328, 15863, 17358, 18532, 18246],
    // alf bet rho
    [15863, 14576, 14354],
  ],
  Cas: [
    // eps del gam alf bet
    [8886, 6686, 4427, 3179, 746],
  ],
  Ari: [
    // alf bet gam
    [9884, 8903, 8832],
  ],
  And: [
    // alf del bet gam
    [677, 3092, 5447, 9640],
  ],
  Peg: [
    // alf bet
    [113963, 113881],
    // alf gam
    [113963, 1067],
  ],
  Tri: [
    // alf bet gam alf
    [8796, 10064, 10670, 8796],
  ],
  Lyr: [
    // alf zet bet gam del zet
    [91262, 91971, 92420, 93194, 92791, 91971],
    // alf eps zet
    [91262, 91926, 91971],
  ],
  Cyg: [
    // alf gam eta bet
    [102098, 100453, 98110, 95947],
    // del gam eps zet
    [97165, 100453, 102488, 104732],
  ],
  Her: [
    // pi eta zet eps pi
    [84380, 81833, 81693, 83207, 84380],
    // zet bet
    [81693, 80816],
    // eps del
    [83207, 84379],
  ],
  Aql: [
    // gam alf bet
    [97278, 97649, 98036],
    // alf del zet
    [97649, 95501, 93747],
    // del lam
    [95501, 93805],
  ],
  Cep: [
    // alf bet gam iot zet alf
    [105199, 106032, 116727, 112724, 109492, 105199],
  ],
  CrB: [
    // the bet alf gam del eps
    [76127, 75695, 76267, 76952, 77512, 78159],
  ],
  Hya: [
    // del sig eta eps zet the iot alf
    [42313, 42402, 42799, 43109, 43813, 45336, 47431, 46390],
  ],
  Cnc: [
    // iot gam del alf
    [43103, 42806, 42911, 44066],
    // del bet
    [42911, 40526],
  ],
});
