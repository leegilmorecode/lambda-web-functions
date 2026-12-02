import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // resolve the tsconfig path aliases (@shared, @use-cases/* etc.)
    tsconfigPaths: true,
  },
  test: {
    environment: 'node',
    env: {
      LOG_LEVEL: 'silent',
    },
    include: ['**/*.test.ts'],
    exclude: ['node_modules', 'cdk.out'],
    // the CDK synth test bundles the app with esbuild so give it some headroom
    testTimeout: 30_000,
  },
});
