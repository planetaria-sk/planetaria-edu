// Walks a published page through its states and reads everything it says: every text node, the
// hidden ones included, and the attributes a reader or a screen reader meets. The clock of the
// page is held, so that two walks of the same page read the same.

export const PAGES = [
  'earth-mars-communication',
  'hohmann-transfer',
  'kepler-second-law',
  'newton-cannon',
  'planetary-transits',
  'supernova-refsdal',
  'cepheids-and-distance',
  'gravitational-lens',
  'geocentric-heliocentric',
  'mars-retrograde-motion',
  'jupiter-moons',
  'galaxy-rotation-curves',
  'image-cutouts',
  'star-field-transits',
  'stellar-parallax',
  'angles-on-the-sky',
  'cosmic-distance-ladder',
];

/**
 * Names, designations and editions that hold a point and are no measured value: they read the
 * same in both formats.
 */
export const NAMES = [
  // A galaxy cluster, in the sentence and in the title of a paper.
  'MACS J1149.5+2223',
  'MACSJ1149.5+2223',
  // The licence of the images and the edition of a catalogue.
  'CC BY 4.0',
  'Creative Commons Attribution 4.0 International',
  'Creative Commons Attribution-ShareAlike 4.0 International',
  'Creative Commons Zero 1.0 Universal',
  'General Catalogue of Variable Stars 5.1',
  // The epoch of a frame of reference.
  'J2000.0',
];

/** @param {string} text */
export const withoutNames = (text) => NAMES.reduce((rest, name) => rest.split(name).join(''), text);

/** The visitor's setting, as the switch to come will keep it. */
export const setFormat = (page, format) =>
  page.addInitScript((value) => localStorage.setItem('planetaria.number-format', value), format);

const MOST_OPTIONS = 40;

/** @returns {string[]} */
function read() {
  const said = [document.title];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement.closest('script, style')) continue;
    const text = node.textContent.trim();
    if (text) said.push(text);
  }
  for (const element of document.body.querySelectorAll('*')) {
    for (const name of ['aria-label', 'aria-valuetext', 'title', 'alt', 'data-reserve', 'label']) {
      if (element.hasAttribute(name)) said.push(`${name}=${element.getAttribute(name)}`);
    }
  }
  return said;
}

/**
 * @param {import('@playwright/test').Page} page A page not yet opened.
 * @param {string} address
 * @returns {Promise<{ state: string, said: string[] }[]>}
 */
export async function walk(page, address) {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await page.goto(address);
  await page.waitForSelector('html[data-ready="true"]', { timeout: 10000 });

  const states = [];
  const note = async (state) => {
    await page.clock.runFor(200);
    states.push({ state, said: await page.evaluate(read) });
  };
  const count = (selector) => page.locator(selector).count();
  /** Sets the n-th control matching the selector, as a person moving it would. */
  const set = (selector, n, how) =>
    page.evaluate(
      ({ selector, n, how }) => {
        const control = document.querySelectorAll(selector)[n];
        if (!control || control.disabled) return false;
        if (how.option !== undefined) {
          const option = control.options[how.option];
          if (!option) return false;
          // An entry that nobody can choose, such as the name of one's own setting.
          if (option.disabled || option.hidden) return 'skip';
          control.selectedIndex = how.option;
        } else if (how.fraction !== undefined) {
          const min = Number(control.min);
          control.value = String(min + how.fraction * (Number(control.max) - min));
        } else {
          control.click();
          return true;
        }
        control.dispatchEvent(new Event('input', { bubbles: true }));
        control.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      },
      { selector, n, how },
    );
  const toTheEnd = async (state) => {
    if (await set('[data-testid="scrub"]', 0, { fraction: 1 })) await note(`${state}, at the end`);
  };

  await note('start');
  await toTheEnd('start');

  const buttons = 'button:not([data-testid="play-toggle"]):not([data-testid="reset"])';
  for (let n = 0; n < (await count(buttons)); n += 1) {
    if (!(await set(buttons, n, {}))) continue;
    await page.clock.runFor(3000);
    await note(`button ${n}`);
    await toTheEnd(`button ${n}`);
  }
  for (let n = 0; n < (await count('select')); n += 1) {
    for (let option = 0; option < MOST_OPTIONS; option += 1) {
      const chosen = await set('select', n, { option });
      if (!chosen) break;
      if (chosen !== 'skip') await note(`select ${n}, option ${option}`);
    }
  }
  const ranges = 'input[type="range"]';
  for (let n = 0; n < (await count(ranges)); n += 1) {
    for (const fraction of [0, 0.37, 1]) {
      if (await set(ranges, n, { fraction })) await note(`range ${n} at ${fraction}`);
    }
  }
  const boxes = 'input[type="checkbox"], input[type="radio"]';
  for (let n = 0; n < (await count(boxes)); n += 1) {
    if (await set(boxes, n, {})) await note(`box ${n}`);
  }
  if (await set('[data-testid="play-toggle"]', 0, {})) {
    await page.clock.runFor(2500);
    await note('played');
  }
  return states;
}
