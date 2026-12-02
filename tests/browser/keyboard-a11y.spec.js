import { test, expect } from '@playwright/test';
import { openShowcase, tid } from './helpers.js';

test.describe('keyboard operation', () => {
  test('Tab reaches every control, in visual order', async ({ page }) => {
    await openShowcase(page);
    const seen = [];
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab');
      seen.push(await page.evaluate(() => document.activeElement?.dataset?.testid ?? null));
    }
    expect(seen).toEqual(['reset', 'play-toggle', 'scrub', 'rate-slider', 'magnitude-slider']);
  });

  test('every control shows a visible focus indicator', async ({ page }) => {
    await openShowcase(page);
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab');
      const focus = await page.evaluate(() => {
        const s = getComputedStyle(document.activeElement);
        return {
          id: document.activeElement.dataset.testid,
          outline: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2,
          shadow: s.boxShadow !== 'none',
        };
      });
      expect(focus.outline || focus.shadow, focus.id).toBe(true);
    }
  });

  test('Space and Enter operate the buttons', async ({ page }) => {
    await openShowcase(page, { query: '?end=20' });
    await tid(page, 'play-toggle').focus();
    await page.keyboard.press('Space');
    expect(await page.evaluate(() => window.showcase.clock.state)).toBe('running');
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => window.showcase.clock.state)).toBe('paused');
    await tid(page, 'reset').focus();
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => window.showcase.clock.state)).toBe('stopped');
  });

  test('arrow keys, Home and End operate the rate slider and its readout follows', async ({
    page,
  }) => {
    await openShowcase(page);
    const value = tid(page, 'rate-slider-readout').locator('.value');
    await tid(page, 'rate-slider').focus();
    await page.keyboard.press('End');
    await expect(value).toHaveText('10.0');
    await page.keyboard.press('Home');
    await expect(value).toHaveText('0.1');
    await page.keyboard.press('ArrowRight');
    await expect(value).toHaveText('0.2');
    await page.keyboard.press('ArrowLeft');
    await expect(value).toHaveText('0.1');
  });

  test('Home and End operate the magnitude slider and the panel row follows', async ({ page }) => {
    await openShowcase(page);
    const sep = ' ';
    await tid(page, 'magnitude-slider').focus();
    await page.keyboard.press('End');
    await expect(tid(page, 'magnitude-slider-readout').locator('.value')).toHaveText(
      `1${sep}000${sep}000${sep}000.000`,
    );
    await expect(page.locator('[data-row="magnitude"] .value')).toHaveText(
      `1${sep}000${sep}000${sep}000.000`,
    );
    await page.keyboard.press('Home');
    await expect(tid(page, 'magnitude-slider-readout').locator('.value')).toHaveText('1.000');
  });

  test('the scrub slider is keyboard operable and drives the clock', async ({ page }) => {
    await openShowcase(page, { query: '?end=20' });
    await tid(page, 'scrub').focus();
    await page.keyboard.press('End');
    expect(await page.evaluate(() => window.showcase.clock.time)).toBe(20);
    await page.keyboard.press('Home');
    expect(await page.evaluate(() => window.showcase.clock.time)).toBe(0);
  });
});

test.describe('accessibility', () => {
  test('every button and slider has an accessible name', async ({ page }) => {
    await openShowcase(page);
    const buttons = page.getByRole('button');
    const sliders = page.getByRole('slider');
    expect(await buttons.count()).toBe(2);
    expect(await sliders.count()).toBe(3);
    for (const group of [buttons, sliders]) {
      for (let i = 0; i < (await group.count()); i++) {
        await expect(group.nth(i)).toHaveAccessibleName(/\S/);
      }
    }
  });

  test('text contrast is at least 4.5:1 for every visible text element', async ({ page }) => {
    await openShowcase(page);
    const worst = await page.evaluate(() => {
      const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const rgba = (css) => {
        probe.clearRect(0, 0, 1, 1);
        probe.fillStyle = '#000';
        probe.fillStyle = css;
        probe.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
        return [r, g, b, a / 255];
      };
      const lum = ([r, g, b]) => {
        const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const backdrop = (el) => {
        for (let e = el; e; e = e.parentElement) {
          const c = rgba(getComputedStyle(e).backgroundColor);
          if (c[3] > 0.99) return c;
        }
        return [255, 255, 255, 1];
      };
      let worst = { ratio: Infinity, text: '' };
      for (const el of document.querySelectorAll('body *')) {
        if (['SCRIPT', 'STYLE', 'CANVAS'].includes(el.tagName) || el.disabled) continue;
        const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (!own) continue;
        const fg = rgba(getComputedStyle(el).color);
        const bg = backdrop(el);
        const [l1, l2] = [lum(fg), lum(bg)].sort((a, b) => b - a);
        const ratio = (l1 + 0.05) / (l2 + 0.05);
        if (ratio < worst.ratio) worst = { ratio, text: el.textContent.trim().slice(0, 30) };
      }
      return worst;
    });
    expect(worst.ratio, worst.text).toBeGreaterThanOrEqual(4.5);
  });

  test('prefers-reduced-motion removes transitions and animations', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openShowcase(page);
    const longest = await page.evaluate(() => {
      const secs = (v) =>
        Math.max(...v.split(',').map((s) => parseFloat(s) * (s.includes('ms') ? 0.001 : 1)));
      let max = 0;
      for (const el of document.querySelectorAll('*')) {
        const s = getComputedStyle(el);
        max = Math.max(max, secs(s.transitionDuration), secs(s.animationDuration));
      }
      return max;
    });
    expect(longest).toBeLessThanOrEqual(0.001);
  });

  test('the page declares its language and the stage canvas is named', async ({ page }) => {
    await openShowcase(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'sk');
    await expect(tid(page, 'stage')).toHaveAttribute('role', 'img');
    await expect(tid(page, 'stage')).toHaveAccessibleName(/\S/);
  });
});
