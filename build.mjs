// Removes the TypeScript types from src/pants.ts and places the script in src/page.template -> index.html
// The same page with src/ps2.css added on top -> ps2.html
import { readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const js = stripTypeScriptTypes(read('src/pants.ts')).replace(/[ \t]+$/gm, '');
const page = read('src/page.template').replace('/*SCRIPT*/', () => js);
writeFileSync(new URL('index.html', import.meta.url), page);
writeFileSync(new URL('ps2.html', import.meta.url), page
  .replace('<html lang="en">', '<html lang="en" data-look="ps2">')
  .replace('</head>', () => `<style>\n${read('src/ps2.css')}</style>\n</head>`));
