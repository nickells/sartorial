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
import { LOADING_SHARE, NEARLY, onChange, tellDressing } from '../shared/handoff.ts';
import { CAST } from '../shared/cast.ts';
import { clamp, lerp } from '../shared/math.ts';
import { creased, printOf, S } from '../wardrobe/state.ts';
import { fit } from '../wardrobe/fit.ts';
import { $, onWear, plugIn } from '../page/controls.ts';
import { paint } from '../page/panel.ts';
import { PS2_LINES, PS2_PIXEL } from './ps2/chip.ts';
import { camera, canvas, MAX_PIXEL_RATIO, renderer, scene, world } from './stage.ts';
import { paintFades, showFades } from './pants/fades.ts';
import { letteringReady } from './art/patterns.ts';
import { garments, simulate } from './cloth/simulate.ts';
import { BOOTS, loaferLeather, shaftLeather, upperLeather } from './shoes/leather.ts';
import { ageAll, sheetsWorn } from './aging.ts';
import { applyLook, drawSilhouette, frame, frameGoal, moveFrame } from './view.ts';
import { built, dress, planOutfit, shownCreases, toBuild } from './dress.ts';
import { calm, setOutside, startIn, step } from './motion.ts';
import { ps2 } from './ps2/backdrop.ts';
import { drawLabels } from './labels.ts';
import { moveLight, setLight, strike } from './light.ts';

let shownW = 0, shownH = 0, stageW = canvas.clientWidth, stageH = canvas.clientHeight;
const resize = () => {
  if (!stageW || !stageH || CAST) return; const w = stageW, h = stageH;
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
let changing = !!CAST; // on the weather page, even his first outfit is put on a little at a time
const PAINT_FRAME_MS = 9, HIDDEN_FRAME_MS = 24; // a longer share while there is nothing to see moving
let planned = false;
/** Things whose materials the graphics card still has to get ready for. On the weather page that is done a few at a time too, by showing it the scene with only one thing in it. */
const unready: InstanceType<typeof THREE.Object3D>[] = []; if (CAST) scene.traverse(o => { if ('material' in o) unready.push(o); });
/** Does one more piece of work towards the next outfit. Returns false once only the swap itself is left. */
const prepareNext = (until: number) => {
  const mesh = unready.pop(); if (mesh) { renderer.compile(Object.assign(Object.create(world) as typeof scene, { traverse: (f: (o: typeof mesh) => void) => f(mesh) }), camera); return true; }
  const sheets = sheetsWorn(), blank = sheets.find(b => b.painted() < b.stages);
  if (blank) { if (blank.partly(until)) blank.paintNext(); return true; }
  const stale = sheets.find(b => !b.aged(S.wear)); if (stale) { stale.age(S.wear, true); return true; }
  if (!paintFades(S.fabric, fit(S.cut, S.shoe), true)) return true;
  if (!planned) { planned = true; planOutfit(); return true; }
  const next = toBuild.shift(); if (next) { built.set(next.id, { key: next.key, pieces: next.build() }); return true; }
  return false;
};
/** Roughly how many milliseconds of work are left before he is dressed. */
const workLeft = () => {
  const MATERIAL = 0.6, LAYER = 30, PIECE = 40, USUAL_PIECES = 4; // milliseconds each takes, and how many pieces to expect before the outfit is planned
  return unready.length * MATERIAL + sheetsWorn().reduce((sum, b) => sum + Math.max(0, b.stages - b.painted()), 0) * LAYER + (planned ? toBuild.length : USUAL_PIECES) * PIECE;
};
let allWork = 0, loadingShare = LOADING_SHARE, dressed = false;
const changeClothes = () => {
  const start = performance.now(), share = !!CAST && !dressed ? HIDDEN_FRAME_MS : PAINT_FRAME_MS, ROOM_FOR_MORE = 0.4; // start another piece of work only early in the frame's share
  do if (!prepareNext(start + share)) { if (performance.now() - start < 1) { changing = false; dress(); built.clear(); } return; }
  while (performance.now() - start < share * ROOM_FOR_MORE);
};
let aging = false; // the slider can move several times a frame, but one repaint is enough
plugIn(() => { changing = true; planned = false; }, applyLook, () => { aging = true; });
if (!CAST) dress(); applyLook(); resize(); if (!CAST) renderer.compile(scene, camera); // get every material ready now rather than the first time it is worn
document.fonts?.load('20px "Dela Gothic One"').then(() => { letteringReady(); if (!changing && S.tee !== 'none' && printOf('tee') !== 'none') ageAll(); }, () => {});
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
let inView = true; // off screen, he rests
if (!CAST) new IntersectionObserver(seen => { inView = seen[seen.length - 1].isIntersecting; }).observe(canvas);
const SETTLE_S = 1.5; // long enough to be in his pose by the time anyone sees him
/** On the weather page he stands still until everyone is ready, and changes when that page has a new outfit for him. */
let resting = !!CAST; setLight(CAST?.outfit.light);
onChange(({ outfit, resting: rest, strike: struck, light }) => {
  if (struck) strike(); if (light) { setLight(light); setOutside(light); }
  if (rest !== undefined) resting = rest; if (!outfit) return;
  Object.assign(S, outfit.wear); setLight(outfit.light); startIn(outfit); dressed = false; allWork = loadingShare = 0; onWear();
});
const EARLY_MS = 2; // screens are never exactly on time, so a frame this close to due is drawn
const draw = (now: number) => {
  if (dressed && (!inView || resting)) return;
  const hidden = !!CAST && !dressed; if (!hidden && now - last < 1000 / DETAIL.fps - EARLY_MS) return;
  const dt = clamp((now - last) / 1000, 0, MAX_STEP); last = now;
  if (changing) { changeClothes(); if (hidden) { const left = workLeft(); allWork ||= left; tellDressing(loadingShare + (NEARLY - loadingShare) * clamp(1 - left / allWork)); if (!changing) for (let t = 0; t < SETTLE_S; t += MAX_STEP) step(MAX_STEP); } } else if (aging) { aging = false; paintFades(S.fabric, fit(S.cut, S.shoe)); showFades(); ageAll(); if (S.shirt !== 'none' && creased() !== shownCreases) onWear(); }
  if (hidden && changing) return;
  keepUp(now);
  step(dt);
  simulate(dt);
  // If wrinkles take too long on this device, go back to the ready-made folds so everything keeps up.
  if (S.live && garments.some(g => g.tooSlow())) { S.live = false; paint(); }
  canvas.dataset.wrinkleMs = garments.map(g => g.ms.toFixed(1)).join(' ');
  if (frame.some((v, i) => Math.abs(v - frameGoal[i]) > 0.01)) { moveFrame(calm.matches || hidden ? frameGoal : frame.map((v, i) => lerp(v, frameGoal[i], Math.min(1, dt * 7)))); resize(); }
  const ready = !changing && garments.every(g => g.ready); if (hidden && !ready) return;
  ps2?.drift(dt); moveLight(now / 1000, dt);
  if (CAST) { /* the page draws everyone at once */ } else if (S.dark) drawSilhouette(); else renderer.render(scene, camera);
  ps2?.shine(); drawLabels(now, dt);
  if (!dressed && ready) { dressed = true; if (CAST) requestAnimationFrame(() => { if (dressed) tellDressing(1); }); /* once this picture of him is on screen */ }
};
if (CAST) CAST.move = draw; else renderer.setAnimationLoop(draw);
