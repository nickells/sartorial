// Bundles src/main.ts and everything it imports, and places the script in src/page.template -> index.html
// The same page with src/ps2.css added on top -> ps2.html, and with src/mini.css -> mini.html
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
// Names are kept as written: the wrinkle solver is handed to its background worker as text.
const js = buildSync({ entryPoints: [fileURLToPath(new URL('src/main.ts', import.meta.url))], bundle: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8' }).outputFiles[0].text;
const page = read('src/page.template').replace('/*SCRIPT*/', () => js);
writeFileSync(new URL('index.html', import.meta.url), page);
/** The same page, drawn as another version, with its own styles on top. */
const version = look => writeFileSync(new URL(`${look}.html`, import.meta.url), page
  .replace('<html lang="en">', `<html lang="en" data-look="${look}">`)
  .replace('</head>', () => `<style>\n${read(`src/${look}.css`)}</style>\n</head>`));
version('ps2');
version('mini');
