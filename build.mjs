// Removes the TypeScript types from src/pants.ts and places the script in src/page.template -> index.html
import { readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const js = stripTypeScriptTypes(read('src/pants.ts')).replace(/[ \t]+$/gm, '');
writeFileSync(new URL('index.html', import.meta.url), read('src/page.template').replace('/*SCRIPT*/', () => js));
