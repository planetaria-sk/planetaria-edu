import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { ROOT, listFiles, read } from '../_helpers/scan.js';

// A no-break space cannot be told from a space by eye: in a locale file it is written as its
// escape, so that a reviewer of the strings sees it.
describe('policy: locale files', () => {
  const files = listFiles(join(ROOT, 'site/locales'), ['.json']);

  it('finds the locale files', () => {
    expect(files.length).toBeGreaterThanOrEqual(4);
  });

  it.each(files)('%s holds no invisible no-break space', (file) => {
    expect(read(file)).not.toMatch(/[\u00a0\u202f]/);
  });
});
