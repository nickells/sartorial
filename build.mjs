// Bundles src/main.ts and everything it imports, and places the script in src/page.template -> index.html
// src/weather/main.ts goes into src/weather.template with it -> weather.html
// The same page with src/ps2.css added on top -> ps2.html, and with src/mini.css -> mini.html
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build, buildSync } from 'esbuild';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
// Names are kept as written: the wrinkle solver is handed to its background worker as text.
const options = entry => ({ entryPoints: [fileURLToPath(new URL(entry, import.meta.url))], bundle: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8', minifyWhitespace: true, minifySyntax: true });
const bundle = entry => buildSync(options(entry)).outputFiles[0].text;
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
// The 3D man in style-guide/index.html is the mini page with only what that post needs. His script is its own file, so the browser fetches and compiles it once for all of him.
/** Every one of these has to be found, so a change in src can't quietly undo one. */
const swap = (text, pairs) => pairs.reduce((t, [from, to]) => { if (!t.includes(from)) throw Error(`style-guide: "${from}" is no longer there to replace`); return t.replace(from, () => to); }, text);
const POST_SOURCE = {
  'shared/version.ts': [
    ['wrinkles: true, paintAhead: true, keepUp: true', 'wrinkles: true, paintAhead: false, keepUp: true'], // painting every boot in case it is picked is most of the work of starting him
    ['polygons: null, shrink: 1', 'polygons: null, shrink: 2'], // at the size he is in the post, his clothes are painted finer than a screen can show
  ],
  'scene/scene.ts': [ // so the post can dress him while he is off screen, where phones hardly draw, and show him only once his clothes are on
    ['plugIn(() => { changing = true; planned = false; }', 'plugIn(() => { changing = true; planned = dressed = false; }'],
    ['else renderer.setAnimationLoop(draw);', 'else { renderer.setAnimationLoop(draw); (window as any).dress = () => { if (!dressed) draw(performance.now()); return dressed; }; }'],
  ],
  'scene/stage.ts': [['#e8b3c2', '#dedcd8']], // a grey stand instead of the pink one
  'scene/motion.ts': [ // so that several of him on screen don't move in step
    ['yawGoal = FACING, time = 0', 'yawGoal = FACING, time = (window.frameElement as any)?.startAt ?? 0'],
    ['nextIdle = FIRST_IDLE,', 'nextIdle = FIRST_IDLE + Math.random() * IDLE_GAP_SPREAD,'],
    // and so that he appears already in his pose, instead of stepping into it. Only before his first pose is he doing just 'still'
    ['if (name !== doing) {', "if (doing === 'still') { doing = name; now = { ...goal }; feet.forEach((foot, n) => { const i = n ? 1 as const : 0 as const; Object.assign(foot, { x: goal[`f${i}x`], z: goal[`f${i}z`], yaw: goal[`f${i}yaw`] }); }); } if (name !== doing) {"],
  ],
  // Leather painted ahead of time by style-guide/leather.ts, which says how the picture is laid out
  'scene/shoes/leather.ts': [
    ['return { rows, paint: (art: Art) => {', `const ready = () => (window as any).leather?.[kind], y = (shaft ? 1536 : foot * 768) + stage * h;
    return { rows: (until: number) => !!ready() || rows(until), paint: (art: Art) => { if (ready()) { [art.c, art.k].forEach((to, i) => to.drawImage(ready(), i * size.w, y, size.w, h, 0, 0, size.w, h)); return; }`],
  ],
};
const forPost = { name: 'post', setup: b => b.onLoad({ filter: /[\\/]src[\\/].*\.ts$/ }, ({ path }) => {
  const swaps = Object.entries(POST_SOURCE).find(([file]) => path.replaceAll('\\', '/').endsWith(`/src/${file}`)); return swaps && { contents: swap(readFileSync(path, 'utf8'), swaps[1]), loader: 'ts' };
}) };
const man = await build({ ...options('src/main.ts'), plugins: [forPost] });
writeFileSync(new URL('style-guide/man.js', import.meta.url), man.outputFiles[0].text);
const mini = readFileSync(new URL('mini.html', import.meta.url), 'utf8'), THREE_TAG = mini.match(/<script src="[^"]*three[^"]*"><\/script>/)[0];
writeFileSync(new URL('style-guide/man.html', import.meta.url), swap(mini.slice(0, mini.indexOf(THREE_TAG)), [
  [mini.match(/<link rel="stylesheet"[^>]*>\n/)[0], ''], // the font is only for the panel, which is hidden
  [mini.match(/<meta name="claude:search"[^>]*>\n/)[0], ''],
]) + `<script>
// The post sets what he wears, and reads it back. He starts once the leather he has on is here, and the other comes after.
window.leather = {};
const fetchLeather = kind => { const i = new Image(); i.src = \`img/leather-\${kind}.webp\`; return i.decode().then(() => { leather[kind] = i; }, () => {}); }; // without it he paints his own
const wearing = frameElement?.wearing ?? {}, LEATHER = ['loafer', 'boot'];
const first = LEATHER.includes(wearing.shoe) ? fetchLeather(wearing.shoe) : Promise.resolve();
window.started = new Promise(done => { window.claude = { hot: { snapshot: f => { window.outfit = f; }, ready: start => first.then(() => { start(wearing); done(); LEATHER.filter(k => k !== wearing.shoe).forEach(fetchLeather); }) } }; });
</script>\n${THREE_TAG}\n<script src="man.js"></script>\n</body>\n</html>\n`);
