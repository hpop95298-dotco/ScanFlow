import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/server.ts'],
  format: ['esm'],
  target: 'node22',
  platform: 'node',
  clean: true,
  sourcemap: true,
  // The shared workspace package ships TypeScript sources, so bundle it into the output.
  noExternal: ['@scanflow/shared'],
});
