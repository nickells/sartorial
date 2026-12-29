// Runs the scene: size, changing clothes, and drawing each frame.
// Loaded in this order, because each part adds itself to the scene as it loads.
import './cloth/solver.ts';
import './ps2/chip.ts';
import './stage.ts';
import './shapes.ts';
import './figure/body.ts';
import './figure/hands.ts';
import './figure/head.ts';
import './shoes/outline.ts';
import './pants/fabric.ts';
import './pants/fades.ts';
import './cloth/garment.ts';
import './pants/pants.ts';
import './art/brushes.ts';
import './art/sheet.ts';
import './art/fronts.ts';
import './art/patterns.ts';
import './art/garments.ts';
import './tops/shapes.ts';
import './tops/tops.ts';
import './tops/collars.ts';
import './extras/belt.ts';
import './extras/hats.ts';
import './extras/hood.ts';
import './extras/bags.ts';
import './extras/glasses.ts';
import './extras/chain.ts';
import './extras/watches.ts';
import './extras/extras.ts';
import './cloth/simulate.ts';
import './shoes/leather.ts';
import './shoes/shoes.ts';
import './aging.ts';
import './view.ts';
import './dress.ts';
import './motion.ts';
import './input.ts';
import './ps2/backdrop.ts';

import { DETAIL, PS2 } from '../shared/version.ts';
import { DRESSED } from '../shared/handoff.ts';
import { clamp, lerp } from '../shared/math.ts';
import { creased, printOf, S } from '../wardrobe/state.ts';
import { fit } from '../wardrobe/fit.ts';
import { $, onWear, plugIn } from '../page/controls.ts';
import { paint } from '../page/panel.ts';
import { PS2_LINES, PS2_PIXEL } from './ps2/chip.ts';
import { camera, canvas, MAX_PIXEL_RATIO, renderer, scene } from './stage.ts';
import { paintFades, showFades } from './pants/fades.ts';
import { letteringReady } from './art/patterns.ts';
import { garments, simulate } from './cloth/simulate.ts';
import { BOOTS, loaferLeather, shaftLeather, upperLeather } from './shoes/leather.ts';
import { ageAll, sheetsWorn } from './aging.ts';
import { applyLook, drawSilhouette, frame, frameGoal, moveFrame } from './view.ts';
import { built, dress, planOutfit, shownCreases, toBuild } from './dress.ts';
import { calm, step } from './motion.ts';
import { ps2 } from './ps2/backdrop.ts';

let shownW = 0, shownH = 0, stageW = canvas.clientWidth, stageH = canvas.clientHeight;
const resize = () => {
  if (!stageW || !stageH) return; const w = stageW, h = stageH;
  if (w !== shownW || h !== shownH) { renderer.setSize(w, h, false); shownW = w; shownH = h; }
  if (PS2) renderer.setDrawingBufferSize(Math.round((PS2_LINES * PS2_PIXEL * w) / h), PS2_LINES, 1);
  camera.aspect = w / h;
  // Fit the framed height, or its width on narrow stages, and leave space for the buttons underneath.
  const half = Math.tan((camera.fov * Math.PI) / 360), [from, at, tall, wide] = frame;
  const ONE_ROW = 60, SHIFT = $('bar').offsetHeight ? 34 : 0, more = Math.min(h / 4, Math.max(0, $('bar').offsetHeight - ONE_ROW)); // in screen pixels: the height of one row of buttons, how far that moves him up, and the height of any further rows
  const dist = Math.max(tall / 2 / half / (1 - more / h), wide / 2 / half / camera.aspect);
  const sink = ((2 * dist * half) / h) * (SHIFT + more / 2);
  camera.position.set(0, from, dist); camera.lookAt(0, at - sink, 0); camera.updateProjectionMatrix();
};
const sizeWatcher = new ResizeObserver(() => { stageW = canvas.clientWidth; stageH = canvas.clientHeight; resize(); }); sizeWatcher.observe(canvas);

// Changing clothes: paint what's missing first, a little each frame, and only then swap. He keeps moving in his old outfit until the new one is ready.
let changing = false;
const PAINT_FRAME_MS = 9;
let planned = false;
/** Does one more piece of work towards the next outfit. Returns false once only the swap itself is left. */
const prepareNext = (until: number) => {
  const sheets = sheetsWorn(), blank = sheets.find(b => b.painted() < b.stages);
  if (blank) { if (blank.partly(until)) blank.paintNext(); return true; }
  const stale = sheets.find(b => !b.aged(S.wear)); if (stale) { stale.age(S.wear, true); return true; }
  if (!paintFades(S.fabric, fit(S.cut, S.shoe), true)) return true;
  if (!planned) { planned = true; planOutfit(); return true; }
  const next = toBuild.shift(); if (next) { built.set(next.id, { key: next.key, pieces: next.build() }); return true; }
  return false;
};
const changeClothes = () => {
  const start = performance.now(), ROOM_FOR_MORE = 0.4; // start another piece of work only early in the frame's share
  do if (!prepareNext(start + PAINT_FRAME_MS)) { if (performance.now() - start < 1) { changing = false; dress(); built.clear(); } return; }
  while (performance.now() - start < PAINT_FRAME_MS * ROOM_FOR_MORE);
};
let aging = false; // the slider can move several times a frame, but one repaint is enough
plugIn(() => { changing = true; planned = false; }, applyLook, () => { aging = true; });
dress(); applyLook(); resize(); renderer.compile(scene, camera); // get every material ready now rather than the first time it is worn
document.fonts?.load('20px "Dela Gothic One"').then(() => { letteringReady(); if (S.tee !== 'none' && printOf('tee') !== 'none') ageAll(); }, () => {});
// Boots take about a second to paint, so do it in small steps before anyone asks for them.
const PAINT_DELAY_MS = 24, PAINT_SLICE_MS = 3, bootSheets = [...BOOTS.flatMap(k => [...upperLeather[k], shaftLeather[k]]), ...loaferLeather];
/** Uses only the time left over between frames, where the browser can say how much that is. */
const whenIdle = (work: (ms: number) => void) => { if ('requestIdleCallback' in window) requestIdleCallback(d => work(d.timeRemaining() - 1)); else setTimeout(work, PAINT_DELAY_MS, PAINT_SLICE_MS); };
const paintAhead = (ms: number) => {
  const next = bootSheets.find(b => b.painted() < b.stages); if (!next) return;
  if (!changing && ms > 1 && next.partly(performance.now() + Math.min(ms, PAINT_FRAME_MS))) next.paintNext();
  whenIdle(paintAhead);
};
if (DETAIL.paintAhead) whenIdle(paintAhead);
// Slow graphics card: draw fewer pixels. If that doesn't help, something else is slow, so go back to full sharpness and leave it.
let counted = 0, since = 0, slowBefore = 0, settledRatio = !DETAIL.keepUp;
const keepUp = (now: number) => {
  const FRAMES = 90, SLOW_MS = 24, HELPED = 0.85, SOFTER = 0.75, LEAST = 1, ratio = renderer.getPixelRatio();
  if (settledRatio || changing || document.hidden) { counted = 0; return; }
  if (!counted++) { since = now; return; } if (counted <= FRAMES) return;
  const each = (now - since) / FRAMES, set = (r: number) => { renderer.setPixelRatio(r); }; counted = 0;
  if (slowBefore && each > slowBefore * HELPED) { set(Math.min(devicePixelRatio, MAX_PIXEL_RATIO)); settledRatio = true; return; }
  if (each < SLOW_MS || ratio <= LEAST) { slowBefore = 0; return; }
  slowBefore = each; set(Math.max(LEAST, ratio * SOFTER));
};
const MAX_STEP = 0.033; // keeps springs steady after a slow frame or a hidden tab
let last = performance.now();
let dressed = false;
let inView = true; // off screen, such as when several of him are in a row to swipe through, he rests
new IntersectionObserver(seen => { inView = seen[seen.length - 1].isIntersecting; }).observe(canvas);
const EARLY_MS = 2; // screens are never exactly on time, so a frame this close to due is drawn
renderer.setAnimationLoop(now => {
  if (!inView && dressed) return;
  if (now - last < 1000 / DETAIL.fps - EARLY_MS) return;
  const dt = clamp((now - last) / 1000, 0, MAX_STEP); last = now;
  if (changing) changeClothes(); else if (aging) { aging = false; paintFades(S.fabric, fit(S.cut, S.shoe)); showFades(); ageAll(); if (S.shirt !== 'none' && creased() !== shownCreases) onWear(); }
  keepUp(now);
  step(dt);
  simulate(dt);
  // If wrinkles take too long on this device, go back to the ready-made folds so everything keeps up.
  if (S.live && garments.some(g => g.tooSlow())) { S.live = false; paint(); }
  canvas.dataset.wrinkleMs = garments.map(g => g.ms.toFixed(1)).join(' ');
  if (frame.some((v, i) => Math.abs(v - frameGoal[i]) > 0.01)) { moveFrame(calm.matches ? frameGoal : frame.map((v, i) => lerp(v, frameGoal[i], Math.min(1, dt * 7)))); resize(); }
  ps2?.drift(dt);
  if (S.dark) drawSilhouette(); else renderer.render(scene, camera);
  ps2?.shine();
  if (!dressed && !changing && garments.every(g => g.ready)) { dressed = true; if (parent !== window) parent.postMessage(DRESSED, location.origin); }
});
