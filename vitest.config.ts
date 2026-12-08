import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Random order (files + tests) every run: an order-dependent test is
    // pollution and must surface in one run.
    sequence: { shuffle: true },
    // Use node environment — canvas pkg provides a headless Canvas2D implementation.
    // jsdom would require additional setup; node + canvas is simpler and sufficient.
    environment: 'node',
    setupFiles: ['./test/vitest-setup.ts'],
    include: ['test/**/*.vitest.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/index.ts'],
    },
  },
})
