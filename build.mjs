// Bundles src/main.ts and everything it imports, and places the script in src/page.template -> index.html
// src/weather/main.ts goes into src/weather.template with it -> weather.html
// The same page with src/ps2.css added on top -> ps2.html, and with src/mini.css -> mini.html
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
// Names are kept as written: the wrinkle solver is handed to its background worker as text.
const bundle = entry => buildSync({ entryPoints: [fileURLToPath(new URL(entry, import.meta.url))], bundle: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8' }).outputFiles[0].text;
const fill = (template, entry) => read(template).replace('/*SCRIPT*/', () => bundle(entry));
const page = fill('src/page.template', 'src/main.ts');
writeFileSync(new URL('index.html', import.meta.url), page);
/** The same page, drawn as another version, with its own styles on top. */
const version = look => writeFileSync(new URL(`${look}.html`, import.meta.url), page
  .replace('<html lang="en">', `<html lang="en" data-look="${look}">`)
  .replace('</head>', () => `<style>\n${read(`src/${look}.css`)}</style>\n</head>`));
version('ps2');
version('mini');
// The weather page has several men in one scene, so the whole fitting room script goes in it as a function, to run once for each, along with the markup that script expects
const room = read('src/page.template').match(/<main>.*<\/main>/s)[0], crew = `const ROOM = ${JSON.stringify(room)};\nconst play = cast => {\n${bundle('src/main.ts')}\n};\n`;
writeFileSync(new URL('weather.html', import.meta.url), read('src/weather.template').replace('/*SCRIPT*/', () => crew + bundle('src/weather/main.ts')));
