import { test, expect } from '@playwright/test';
import { openShowcase } from './helpers.js';

// Every locale value is replaced by a marker built from its key. If any visible text in the
// kit survives unmarked, a user-facing literal bypassed the localisation loader.
test('no user-facing literal outside the locale files', async ({ page }) => {
  await page.route('**/locales/**/*.json', async (route) => {
    const res = await route.fetch();
    const data = await res.json();
    const marked = Object.fromEntries(Object.keys(data).map((k) => [k, `§${k}§`]));
    await route.fulfill({ response: res, json: marked });
  });
  await openShowcase(page);

  const found = await page.evaluate(() => {
    const texts = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (['SCRIPT', 'STYLE'].includes(n.parentElement.tagName)) continue;
      const t = n.textContent.trim();
      if (t) texts.push(t);
    }
    const attrs = [];
    for (const el of document.querySelectorAll('[aria-label],[title],[alt],[placeholder]')) {
      for (const a of ['aria-label', 'title', 'alt', 'placeholder']) {
        if (el.hasAttribute(a)) attrs.push(el.getAttribute(a));
      }
    }
    return { texts, attrs, title: document.title };
  });

  const marker = /^§[^§]+§$/;
  const number = new RegExp('^[\\u2212\\d\\u202F.]+$');
  const strays = found.texts.filter((t) => !marker.test(t) && !number.test(t));
  expect(strays).toEqual([]);
  expect(found.attrs.filter((a) => !marker.test(a))).toEqual([]);
  expect(found.title).toMatch(marker);
  expect(found.texts.filter((t) => marker.test(t)).length).toBeGreaterThanOrEqual(15);
});
