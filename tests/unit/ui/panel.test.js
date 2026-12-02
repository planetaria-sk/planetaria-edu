import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createNumericPanel } from '../../../site/lib/ui/panel.js';
import { byClass, fakeDocument } from '../_helpers/fakeDom.js';

beforeEach(() => vi.stubGlobal('document', fakeDocument));
afterEach(() => vi.unstubAllGlobals());

describe('panel: text rows', () => {
  const make = () =>
    createNumericPanel({
      t: (k) => k,
      rows: [{ key: 'status', labelKey: 'label', type: 'text', reserve: ['short', 'longest one'] }],
    });

  it('keeps a hidden copy of every text it may show, to reserve exactly that room', () => {
    const sizers = byClass(make().element, 'sizer');
    expect(sizers.map((s) => s.textContent)).toEqual(['short', 'longest one']);
    for (const s of sizers) expect(s.getAttribute('aria-hidden')).toBe('true');
  });

  it('writes the shown text into the value cell only', () => {
    const panel = make();
    panel.setText('status', 'now');
    expect(byClass(panel.element, 'value').map((v) => v.textContent)).toEqual(['now']);
  });
});
