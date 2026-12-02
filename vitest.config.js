import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.js'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['site/lib/core/**/*.js', 'site/lib/physics/**/*.js'],
      reporter: ['text', 'html'],
      thresholds: { lines: 100 },
    },
  },
});
