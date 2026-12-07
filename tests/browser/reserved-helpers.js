// The reserved pages as the contracts of chores c2 and c3 list them: address and star seed, in
// the order of the home page. Kept apart from the list the site reads, so that the tests do not
// compare it with itself. A page keeps its seed when another is put in before it.
import { expect } from '@playwright/test';

/** @type {{ slug: string, seed: number }[]} */
export const RESERVED = [{ slug: 'crisis-in-cosmology', seed: 20261222 }];

/** The page a reserved address holds: the shared module and nothing of its own. */
export const templateOf = (slug) => `<!doctype html>
<html lang="sk">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title></title>
    <link rel="icon" href="data:," />
    <link rel="stylesheet" href="../../lib/ui/base.css" />
    <link rel="stylesheet" href="../../lib/ui/reserved-page.css" />
    <script type="module" src="../../lib/ui/reserved-page.js"></script>
  </head>
  <body>
    <main class="sim" data-reserved="${slug}"></main>
  </body>
</html>
`;

export const STAR_COUNT = 260;

export async function openReserved(page, slug, { base = '/' } = {}) {
  const response = await page.goto(`${base}site/simulations/${slug}/`);
  expect(response.status(), `${slug} is served`).toBe(200);
  await page.waitForSelector('html[data-ready="true"]', { timeout: 5000 });
}

export const noOverflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
