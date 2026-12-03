// The reserved pages as the contract of chore c2 lists them: address and star seed. Kept apart
// from the list the site reads, so that the tests do not compare it with itself.
import { expect } from '@playwright/test';

export const RESERVED = [
  'kepler-second-law',
  'newton-cannon',
  'planetary-transits',
  'supernova-refsdal',
  'cepheids-and-distance',
  'gravitational-lens',
  'geocentric-heliocentric',
  'jupiter-moons',
  'galaxy-rotation-curves',
].map((slug, i) => ({ slug, seed: 20261204 + i }));

export const STAR_COUNT = 260;

export async function openReserved(page, slug, { base = '/' } = {}) {
  const response = await page.goto(`${base}site/simulations/${slug}/`);
  expect(response.status(), `${slug} is served`).toBe(200);
  await page.waitForSelector('html[data-ready="true"]', { timeout: 5000 });
}

export const noOverflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
