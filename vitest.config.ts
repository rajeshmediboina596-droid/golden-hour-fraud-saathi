import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/tests/**/*.test.ts', 'server/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/lib/**/*.ts'],
      // browser-only wrappers are exercised by the Playwright suite instead
      exclude: ['src/lib/speech.ts', 'src/lib/clipboard.ts'],
      reporter: ['text', 'text-summary'],
      thresholds: { lines: 90, statements: 90, functions: 90 },
    },
  },
});
