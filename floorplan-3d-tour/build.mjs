// يبني index.html واحدًا مكتفيًا بذاته (Three.js + الجولة) من src/
// الاستخدام: npm i three esbuild && node build.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = await build({
  entryPoints: [join(here, 'src/app.js')], bundle: true, minify: true, format: 'iife', write: false,
  nodePaths: (process.env.NODE_PATH || '').split(':').filter(Boolean), legalComments: 'none',
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync(join(here, 'src/template.html'), 'utf8').replace('/*__BUNDLE__*/', () => js);
writeFileSync(join(here, 'index.html'), html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
