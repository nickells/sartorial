// Paints the leather of the shoes in the post once and keeps it as pictures, since working it out dot by dot is slow and always gives the same result.
// Run it again after changing src/scene/shoes/leather.ts: node build.mjs && node --import tsx style-guide/leather.ts && node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { openBrowser } from '../pipeline/stage.ts';

const KINDS = ['loafer', 'boot'], QUALITY = 0.8, PAGE = 'http://leather.localhost/', PAINTED_MS = 30_000;
const PAINT = 'art.c.putImageData(color!, 0, 0);', BOOT_SHAFT_AT = 1536, FOOT_TALL = 768, WIDE = 640;
// The app's own script, except that it also hands over each piece of leather as it is painted
const script = (await build({ entryPoints: [fileURLToPath(new URL('../src/main.ts', import.meta.url))], bundle: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8', plugins: [{ name: 'keep-leather', setup: b => b.onLoad({ filter: /shoes[\\/]leather\.ts$/ }, ({ path }) => {
  const from = readFileSync(path, 'utf8'); if (!from.includes(PAINT)) throw Error('leather.ts no longer paints the way this expects');
  return { loader: 'ts', contents: from.replace(PAINT, () => `(window as any).keepLeather(kind, (shaft ? ${BOOT_SHAFT_AT} : foot * ${FOOT_TALL}) + stage * h, color, bump); ${PAINT}`) };
}) }] })).outputFiles[0].text;
const mini = readFileSync(new URL('../mini.html', import.meta.url), 'utf8'), page = mini.slice(0, mini.lastIndexOf('<script>'));
const browser = await openBrowser();
for (const kind of KINDS) {
  const tab = await browser.newPage({ viewport: { width: 700, height: 600 } }); // tall enough for him to be drawn in full detail
  // One picture: color on the left, relief on the right. Down it go the left shoe, the right shoe, then the shaft of a boot, each new, worn and beaten up. build.mjs reads it back the same way.
  const tall = kind === 'boot' ? BOOT_SHAFT_AT + 3 * 128 : BOOT_SHAFT_AT;
  await tab.route(PAGE, r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: `${page}<script>
    const kept = document.createElement('canvas'); kept.width = ${WIDE * 2}; kept.height = ${tall};
    window.keepLeather = (kind, y, color, bump) => { if (kind !== '${kind}') return; const g = kept.getContext('2d'); g.putImageData(color, 0, y); g.putImageData(bump, ${WIDE}, y); };
    window.claude = { hot: { data: { shoe: '${kind}', sockless: true } } };
  </script><script>${script}</script></body></html>` }));
  await tab.goto(PAGE); await tab.waitForFunction('document.querySelector("#view").dataset.wrinkleMs', undefined, { timeout: PAINTED_MS });
  if (await tab.evaluate(`kept.getContext('2d').getImageData(0, 0, kept.width, kept.height).data.some((v, i) => i % 4 === 3 && v < 255)`)) throw Error(`Some of the ${kind} was never painted`);
  const url = await tab.evaluate(`kept.toDataURL('image/webp', ${QUALITY})`) as string;
  writeFileSync(new URL(`img/leather-${kind}.webp`, import.meta.url), Buffer.from(url.split(',')[1], 'base64')); await tab.close();
}
await browser.close();
