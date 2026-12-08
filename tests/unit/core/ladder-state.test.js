// SIM-022: the state of the page. Reference values are worked by hand from the published figures
// in the comments, not taken from the code under test.
import { describe, it, expect } from 'vitest';
import {
  DEFAULTS,
  WHERE_IDS,
  computeState,
  createSession,
  examples,
  travelTime,
} from '../../../site/lib/core/ladder-state.js';
import { EDGE, OBJECTS, RUNG_IDS, UNCERTAINTY } from '../../../site/lib/physics/ladder-data.js';
import { PARSEC } from '../../../site/lib/physics/constants.js';

const MPC = 1e6 * PARSEC;
const starts = RUNG_IDS.map((id) => UNCERTAINTY[id].percent);

describe('SIM-022 the state of the page', () => {
  it('opens on the ladder, the Cepheids chosen, the further methods hidden', () => {
    expect(DEFAULTS).toEqual({ view: 'ladder', rung: 'cepheids', further: false, method: null });
    const state = computeState({});
    expect(state.view).toBe('ladder');
    expect(state.detail.kind).toBe('rung');
    expect(state.detail.id).toBe('cepheids');
    expect(state.further).toBe(false);
    expect(state.sigmas).toEqual(starts);
  });

  it('the detail of a rung: its reach, what calibrates it and what it calibrates, its objects', () => {
    const cepheids = computeState({ rung: 'cepheids' }).detail;
    expect(cepheids.calibratedBy).toBe('parallax');
    expect(cepheids.calibrates).toBe('supernovae');
    expect(cepheids.objects).toEqual(['galcentre', 'lmc', 'andromeda', 'm101', 'virgo']);
    const radar = computeState({ rung: 'radar' }).detail;
    expect(radar.calibratedBy).toBeNull();
    expect(radar.calibrates).toBe('parallax');
    expect(computeState({ rung: 'redshift' }).detail.calibrates).toBeNull();
    expect(cepheids.from).toBeLessThan(cepheids.to);
  });

  it('refuses a rung, a view or a method it does not know', () => {
    expect(() => computeState({ rung: 'astrology' })).toThrow(RangeError);
    expect(() => computeState({ view: 'third' })).toThrow(RangeError);
    expect(() => computeState({ further: true, method: 'tea leaves' })).toThrow(RangeError);
    expect(() => computeState({ further: false, method: 'bao' })).toThrow(RangeError);
  });

  it('a further method replaces the detail of a rung while it is chosen', () => {
    const state = computeState({ further: true, method: 'bao' });
    expect(state.detail).toEqual({ kind: 'method', id: 'bao' });
  });
});

describe('SIM-022.10 the uncertainties and what follows from them', () => {
  // Independent errors add in quadrature: with 3, 4 and 12 per cent the three together are
  // sqrt(9 + 16 + 144) = 13 per cent.
  it('accumulates by the root of the sum of squares, rung by rung', () => {
    const state = computeState({ sigmas: [0.001, 3, 4, 12, 20] });
    expect(state.accumulated[1]).toBeCloseTo(Math.hypot(0.001, 3), 12);
    expect(state.accumulated[3]).toBeCloseTo(Math.sqrt(9 + 16 + 144), 5);
    expect(state.accumulated[4]).toBeCloseTo(Math.sqrt(9 + 16 + 144 + 400), 5);
  });

  it('puts seven objects and the edge in view 2, each with the uncertainty of its own rung', () => {
    expect(WHERE_IDS).toEqual([
      'sun',
      'proxima',
      'lmc',
      'andromeda',
      'sn1994d',
      'quasar3c273',
      'jades',
    ]);
    const { where } = computeState({ view: 'where', sigmas: [1, 2, 3, 4, 5] });
    expect(where.objects.map((o) => o.id)).toEqual(WHERE_IDS);
    const byId = Object.fromEntries(where.objects.map((o) => [o.id, o]));
    expect(byId.sun.percent).toBeCloseTo(1, 9);
    expect(byId.proxima.percent).toBeCloseTo(Math.sqrt(1 + 4), 9);
    expect(byId.andromeda.percent).toBeCloseTo(Math.sqrt(1 + 4 + 9), 9);
    expect(byId.sn1994d.percent).toBeCloseTo(Math.sqrt(1 + 4 + 9 + 16), 9);
    expect(byId.jades.percent).toBeCloseTo(Math.sqrt(55), 9);
    expect(where.edge.percent).toBeCloseTo(Math.sqrt(55), 9);
  });

  it('the bar of an object is its distance times one plus or minus the share', () => {
    const { where } = computeState({ view: 'where', sigmas: [1, 2, 3, 4, 5] });
    const andromeda = where.objects.find((o) => o.id === 'andromeda');
    const d = OBJECTS.find((o) => o.id === 'andromeda').distance;
    const share = Math.sqrt(14) / 100;
    expect(andromeda.distance).toBe(d);
    expect(andromeda.low).toBeCloseTo(d * (1 - share), 3);
    expect(andromeda.high).toBeCloseTo(d * (1 + share), 3);
    expect(where.edge.distance).toBe(EDGE.distance);
    expect(where.edge.high).toBeCloseTo(EDGE.distance * (1 + Math.sqrt(55) / 100), 3);
  });

  it('the bars follow the sliders: a greater uncertainty, a wider bar', () => {
    const narrow = computeState({ sigmas: [0.001, 1, 1, 1, 1] }).where;
    const wide = computeState({ sigmas: [0.001, 1, 15, 1, 1] }).where;
    const width = (w, id) => {
      const o = w.objects.find((one) => one.id === id);
      return o.high - o.low;
    };
    expect(width(wide, 'andromeda')).toBeGreaterThan(width(narrow, 'andromeda'));
    expect(width(wide, 'proxima')).toBe(width(narrow, 'proxima'));
    expect(wide.edge.high - wide.edge.low).toBeGreaterThan(narrow.edge.high - narrow.edge.low);
  });

  it('refuses an uncertainty outside the range of the sliders, or a wrong number of them', () => {
    expect(() => computeState({ sigmas: [0, 1, 1, 1, 1] })).toThrow(RangeError);
    expect(() => computeState({ sigmas: [1, 1, 1, 1, 21] })).toThrow(RangeError);
    expect(() => computeState({ sigmas: [1, 1, 1] })).toThrow(RangeError);
  });
});

describe('SIM-022.3 the worked examples, made by the models of the pages that teach the methods', () => {
  it('radar: the round trip of light to the Moon, 2.56 s', () => {
    expect(examples().radar.roundTrip).toBeCloseTo((2 * 384400e3) / 299792458, 9);
  });
  // Gaia: 768.0665 mas, 1 / 0.7680665 arcsec = 1.3020 pc.
  it('parallax: Proxima Centauri, 1.302 pc', () => {
    expect(examples().parallax.distance / PARSEC).toBeCloseTo(1.302, 3);
  });
  it('Cepheids: the star V1 of Andromeda gives the distance of the preset of the page on Cepheids', () => {
    const { distance, found } = examples().cepheids;
    expect(found / distance).toBeCloseTo(1, 9);
    expect(distance / PARSEC).toBeGreaterThan(7e5);
    expect(distance / PARSEC).toBeLessThan(8e5);
  });
  // m = 15.712, M = -19.253: 10^((15.712 + 19.253 + 5) / 5) pc = 98.4 Mpc.
  it('supernovae: Coma from its brightness, 98.4 Mpc against the published 98.5', () => {
    expect(examples().supernovae.distance / MPC).toBeCloseTo(98.4, 1);
  });
  // The two objects of the page with a redshift: the speed of recession today is H0 times the
  // distance today of the page's cosmology, H0 = 67.4 km/s/Mpc, and is not c times z. The check is
  // an independent trapezoid sum of c / H(z) over z, with a flat universe of matter, radiation and
  // a cosmological constant (Planck 2018 VI: Om = 0.315, Or = 9.2096e-5).
  describe('redshift: Abell 370 and JADES-GS-z14-0, the speed of recession today', () => {
    const C = 299792458;
    const h0 = (67.4 * 1000) / MPC;
    const om = 0.315;
    const or = 9.2096e-5;
    const reference = (z) => {
      const n = 200000;
      const e = (x) => Math.sqrt(or * (1 + x) ** 4 + om * (1 + x) ** 3 + (1 - om - or));
      let sum = 0;
      for (let i = 0; i < n; i++) sum += 0.5 * (1 / e((i * z) / n) + 1 / e(((i + 1) * z) / n));
      return ((C / h0) * sum * z) / n;
    };
    const example = (id) => examples().redshift.objects.find((one) => one.object === id);

    it('has exactly the two objects', () => {
      expect(examples().redshift.objects.map((one) => one.object)).toEqual(['abell370', 'jades']);
    });
    for (const [id, z] of [
      ['abell370', 0.375],
      ['jades', 14.32],
    ]) {
      it(`${id}: z = ${z}, the distance today and H0 times it`, () => {
        const one = example(id);
        expect(one.z).toBe(z);
        expect(one.distance / reference(z)).toBeCloseTo(1, 4);
        expect(one.speed / (h0 * reference(z))).toBeCloseTo(1, 4);
        expect(one.ratio).toBeCloseTo(one.speed / C, 12);
      });
    }
    // The words of the page are fixed text: "tretina rýchlosti svetla" and "viac než dvojnásobok".
    it('justifies the words "a third of c" and "more than twice c"', () => {
      expect(example('abell370').ratio).toBeGreaterThan(0.3);
      expect(example('abell370').ratio).toBeLessThan(0.37);
      expect(example('jades').ratio).toBeGreaterThan(2);
    });
    it('is about a third of c for Abell 370 and over twice c for JADES-GS-z14-0', () => {
      expect(example('abell370').ratio).toBeGreaterThan(0.3);
      expect(example('abell370').ratio).toBeLessThan(0.4);
      expect(example('jades').ratio).toBeGreaterThan(2);
      expect(example('jades').ratio).toBeLessThan(2.6);
      // c times z is not the speed.
      expect(example('abell370').speed).not.toBeCloseTo(C * 0.375, -3);
    });
  });
});

describe('SIM-022 the session', () => {
  it('chooses a view, a rung, shows the further methods and chooses one', () => {
    const session = createSession();
    session.chooseView('where');
    expect(session.getState().view).toBe('where');
    session.chooseRung('radar');
    expect(session.getState().detail.id).toBe('radar');
    session.setFurther(true);
    session.chooseMethod('cmb');
    expect(session.getState().detail).toEqual({ kind: 'method', id: 'cmb' });
    session.chooseRung('parallax');
    expect(session.getState().detail).toMatchObject({ kind: 'rung', id: 'parallax' });
    expect(session.getState().method).toBeNull();
  });

  it('hiding the further methods drops the chosen one', () => {
    const session = createSession();
    session.setFurther(true);
    session.chooseMethod('sirens');
    session.setFurther(false);
    expect(session.getState().method).toBeNull();
    expect(session.getState().detail.kind).toBe('rung');
  });

  it('moves a slider and returns the sliders to their starts, nothing else', () => {
    const session = createSession();
    session.chooseRung('radar');
    session.setSigma(2, 11);
    expect(session.getState().sigmas[2]).toBe(11);
    session.resetSigmas();
    expect(session.getState().sigmas).toEqual(starts);
    expect(session.getState().detail.id).toBe('radar');
    expect(() => session.setSigma(7, 1)).toThrow(RangeError);
  });

  it('reset returns everything, and listeners hear every change', () => {
    const session = createSession();
    let heard = 0;
    const stop = session.subscribe(() => heard++);
    session.chooseView('where');
    session.setSigma(0, 5);
    session.reset();
    expect(session.getState()).toEqual(computeState({}));
    expect(heard).toBe(3);
    stop();
    session.chooseView('where');
    expect(heard).toBe(3);
  });
});

describe('SIM-022.12 the light travel time beside a distance today', () => {
  it('is given for the objects placed by their redshift, and only for them', () => {
    expect(travelTime('moon')).toBeNull();
    expect(travelTime('coma')).toBeNull();
    const years = (id) => travelTime(id) / (365.25 * 86400);
    // Light from z = 14.32 left about 290 million years after the beginning (ESA/Webb), so it
    // travelled all but that of the age of the universe, 13.5 Gyr for Planck (age 13.797 Gyr).
    expect(years('jades')).toBeGreaterThan(13.3e9);
    expect(years('jades')).toBeLessThan(13.8e9);
    expect(years('cmb')).toBeGreaterThan(13.7e9);
    expect(years('cmb')).toBeLessThan(13.8e9);
    expect(years('quasar3c273')).toBeGreaterThan(1.8e9);
    expect(years('quasar3c273')).toBeLessThan(2.1e9);
    expect(years('quasar3c273')).toBeLessThan(years('bullet'));
    expect(years('bullet')).toBeLessThan(years('jades'));
  });
});
