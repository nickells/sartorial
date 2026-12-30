// Fitting room. One unit in the 3D scene is one inch, so cuts use real garment measurements.
// THREE is a global from the three.js script tag; its types come from @types/three.
import { DETAIL, watchSize } from './shared/version.ts';
import { CAST } from './shared/cast.ts';
import { type State } from './wardrobe/types.ts';
import { FABRICS, PRESETS, STYLES } from './wardrobe/items.ts';
import { S } from './wardrobe/state.ts';
import { $, legsOf } from './page/controls.ts';
import { paint } from './page/panel.ts';
import { handedOver, LOADING_SHARE, tellDressing } from './shared/handoff.ts';

const given = handedOver();
/** Loads the slowest parts of the scene one per frame, in the order scene.ts wants them, so the weather page keeps moving. */
const loadGently = async () => {
  const parts = [() => import('./scene/stage.ts'), () => import('./scene/figure/hands.ts'), () => import('./scene/figure/head.ts'), () => import('./scene/pants/pants.ts'), () => import('./scene/tops/collars.ts'), () => import('./scene/extras/extras.ts'), () => import('./scene/shoes/shoes.ts')];
  for (const [i, part] of parts.entries()) { await part(); tellDressing(((i + 1) / parts.length) * LOADING_SHARE); await new Promise(requestAnimationFrame); }
};
const start = (kept: Partial<State>) => {
  const saved = { ...kept, ...given?.wear };
  if ((saved.shirt as string) === 'tee') Object.assign(saved, { tee: 'tee', shirt: 'none' });
  if (saved.shoe && saved.sockless === undefined) saved.sockless = saved.shoe === 'loafer';
  Object.assign(S, saved); if (S.preset in PRESETS) S.cut = { ...PRESETS[S.preset], ...legsOf(S.cut) }; // an untouched cut follows its current measurements
  if ((S.tab as string) === 'belt') S.tab = 'pants'; if (S.belt !== 'none' && !(S.belt in STYLES.belt)) S.belt = 'strap'; if (!(S.fabric in FABRICS)) S.fabric = 'raw'; S.close = S.close === true; for (const id of ['parka', 'mackinaw'] as const) { if ((S.outer as string) === id) Object.assign(S, { outer: 'none', coat: id }); if ((S.last.outer as string) === id) delete S.last.outer; } // choices saved by an older version of the page
  if (!DETAIL.wrinkles) S.live = false;
  paint();
  (CAST ? loadGently() : Promise.resolve()).then(() => import('./scene/scene.ts')).then(() => given && import('./scene/motion.ts')).then(m => m && given && m.startIn(CAST ? given : { ...given, facing: undefined })).catch(err => { console.error(err); $('fail').hidden = false; });
};
interface Hot { data?: Partial<State>; ready?: (f: (d: Partial<State>) => void) => void; snapshot?: (f: () => State) => void }
const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;
hot?.snapshot?.(() => S);
watchSize();
if (hot?.ready) hot.ready(d => start(d ?? {})); else start(hot?.data ?? {});
