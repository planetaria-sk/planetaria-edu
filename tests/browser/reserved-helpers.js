// The reserved pages as the contracts of chores c2 and c3 list them: address and star seed, in
// the order of the home page. Kept apart from the list the site reads, so that the tests do not
// compare it with itself. A page keeps its seed when another is put in before it.
import { expect } from '@playwright/test';

export const RESERVED = [
  ['kepler-second-law', 20261204],
  ['newton-cannon', 20261205],
  ['planetary-transits', 20261206],
  ['supernova-refsdal', 20261207],
  ['cepheids-and-distance', 20261208],
  ['gravitational-lens', 20261209],
  ['geocentric-heliocentric', 20261210],
  ['mars-retrograde-motion', 20261213],
  ['jupiter-moons', 20261211],
  ['galaxy-rotation-curves', 20261212],
].map(([slug, seed]) => ({ slug, seed }));

export const STAR_COUNT = 260;

export async function openReserved(page, slug, { base = '/' } = {}) {
  const response = await page.goto(`${base}site/simulations/${slug}/`);
  expect(response.status(), `${slug} is served`).toBe(200);
  await page.waitForSelector('html[data-ready="true"]', { timeout: 5000 });
}

export const noOverflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
