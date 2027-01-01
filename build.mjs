// Bygger src/ till index.html + assets/. Kör: npm install && npm run build
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const common = {
  bundle: true,
  minify: true,
  format: 'esm',
  target: ['chrome109', 'safari16.4', 'firefox115'],
  legalComments: 'none',
  loader: { '.woff2': 'file' },
  assetNames: '[name]',
  outdir: 'assets',
};
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 8);

// Molndelen (Firebase) är en egen fil så att skärmen visas utan att vänta på den.
await build({ ...common, entryPoints: { cloud: 'src/cloud.js' } });
await build({
  ...common,
  entryPoints: { main: 'src/main.jsx' },
  jsx: 'automatic',
  define: {
    'process.env.NODE_ENV': '"production"',
    CLOUD_URL: JSON.stringify(`./cloud.js?v=${hash('assets/cloud.js')}`),
  },
});

const html = readFileSync('src/index.html', 'utf8')
  .replaceAll('%CSS%', `assets/main.css?v=${hash('assets/main.css')}`)
  .replaceAll('%JS%', `assets/main.js?v=${hash('assets/main.js')}`);
writeFileSync('index.html', html);
