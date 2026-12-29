// Fitting room. One unit in the 3D scene is one inch, so cuts use real garment measurements.
// THREE is a global from the three.js script tag; its types come from @types/three.
import { DETAIL, watchSize } from './shared/version.ts';
import { type State } from './wardrobe/types.ts';
import { FABRICS, PRESETS, STYLES } from './wardrobe/items.ts';
import { S } from './wardrobe/state.ts';
import { $, legsOf } from './page/controls.ts';
import { paint } from './page/panel.ts';

const start = (saved: Partial<State>) => {
  if ((saved.shirt as string) === 'tee') Object.assign(saved, { tee: 'tee', shirt: 'none' });
  if (saved.shoe && saved.sockless === undefined) saved.sockless = saved.shoe === 'loafer';
  Object.assign(S, saved); if (S.preset in PRESETS) S.cut = { ...PRESETS[S.preset], ...legsOf(S.cut) }; // an untouched cut follows its current measurements
  if ((S.tab as string) === 'belt') S.tab = 'pants'; if (S.belt !== 'none' && !(S.belt in STYLES.belt)) S.belt = 'strap'; if (!(S.fabric in FABRICS)) S.fabric = 'raw'; S.close = S.close === true; // choices saved by an older version of the page
  if (!DETAIL.wrinkles) S.live = false;
  paint();
  import('./scene/scene.ts').catch(err => { console.error(err); $('fail').hidden = false; });
};
interface Hot { data?: Partial<State>; ready?: (f: (d: Partial<State>) => void) => void; snapshot?: (f: () => State) => void }
const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;
hot?.snapshot?.(() => S);
watchSize();
if (hot?.ready) hot.ready(d => start(d ?? {})); else start(hot?.data ?? {});
