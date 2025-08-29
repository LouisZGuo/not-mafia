import { build } from 'esbuild';

await build({
  bundle: true,
  mainFields: ['main', 'module'],
  platform: 'node',
  outfile: 'dist/bundle.js',
  entryPoints: ['src/main.ts'],
  packages: 'bundle',
  sourcemap: 'inline',
  logLevel: 'info',
});
