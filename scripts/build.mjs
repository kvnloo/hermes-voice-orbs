import { build } from 'esbuild'

await build({
  entryPoints: ['src/plugin.js'],
  outfile: 'desktop/plugin.js',
  bundle: true,
  platform: 'browser',
  format: 'esm',
  target: 'chrome130',
  minify: true,
  legalComments: 'inline',
  external: ['@hermes/plugin-sdk', 'react', 'react/jsx-runtime']
})
