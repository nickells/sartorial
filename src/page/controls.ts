// Controls: one tab per piece of clothing.
import { CAST } from '../shared/cast.ts';
import { type Cut, type PieceId, type TabId } from '../wardrobe/types.ts';
import { type Item, ITEMS, PRESETS, SLIDER_STEP, SLIDERS, STYLES } from '../wardrobe/items.ts';
import { FASTENS, PRINTS, S, TOPS } from '../wardrobe/state.ts';
import { cutIcon, SHORTS_MAX, SHORTS_MIN, SHORTS_STEP } from '../wardrobe/fit.ts';

export const $ = <T extends Element = HTMLElement>(id: string) => (CAST?.page ?? document).getElementById(id) as unknown as T;
export let onWear: () => void = () => {}; // the 3D scene plugs in here once it starts
export let onLook: () => void = () => {};
export let onAge: () => void = () => {};
export const plugIn = (wear: () => void, look: () => void, age: () => void) => { onWear = wear; onLook = look; onAge = age; };

export const TABS: Record<TabId, string> = { hat: 'Hat', tee: 'T-shirt', shirt: 'Button-down', mid: 'Knit', vest: 'Vest', outer: 'Jacket', coat: 'Coat', scarf: 'Neckwear', pants: 'Pants', shoe: 'Shoes', bag: 'Bag', glasses: 'Glasses', chain: 'Chain', watch: 'Watch' };
/** Line drawings for the tabs, on a 24 by 24 grid. */
const SYMBOLS: Record<TabId, string> = {
  hat: 'M2.5 16.5c5 3 14 3 19 0M6.5 18 7.3 8.5c.2-2.3 2.2-2.8 4.7-1.5 2.5-1.3 4.5-.8 4.7 1.5l.8 9.5M7 14.2c3 1.2 7 1.2 10 0',
  tee: 'M8.5 4 3 7l2 4.3 2.5-1.1V20h9v-9.8l2.5 1.1L21 7l-5.5-3c-1 2.2-6 2.2-7 0Z',
  shirt: 'M8.5 3.5 4.5 6 3 18h3l1.5-6.5v9h9v-9L18 18h3L19.5 6l-4-2.5L12 7ZM12 7v13.5M8.5 3.5 8 8l4-1 4 1-.5-4.5M14 11.5h.1M14 14.5h.1M14 17.5h.1',
  mid: 'M9 4 4.5 6.5 3 18h3.2l1.3-6v8.5h9V12l1.3 6H21L19.5 6.5 15 4c-1 1.7-5 1.7-6 0ZM7.5 17.8h9M9.8 9.5 12 11.5l2.2-2M9.8 13 12 15l2.2-2',
  vest: 'M8.5 3 6 5c.6 3-.1 5-1.5 6.2V20.5h15v-9.3C18.1 10 17.4 8 18 5l-2.5-2L12 10.5ZM12 10.5v10M4.5 14.5H12M12 14.5h7.5M4.5 17.5h15',
  outer: 'M9 3.5 4.5 6 3 17.5h3.2l1.3-5V19h9v-6.5l1.3 5H21L19.5 6 15 3.5ZM9 3.5 8.5 9l3.5-2 3.5 2-.5-5.5M12 7v12M9 14.5h1.2M13.8 14.5H15',
  coat: 'M9 2.5 5 4.5l-1.5 10h2.7L7 10 5.5 21.5h13L17 10l.8 4.5h2.7L19 4.5l-4-2L12 10ZM12 10v11.5M8.3 15.5h1.5M14.2 15.5h1.5',
  scarf: 'M7 4.5c2.5-2 7.5-2 10 0 1 2.2 0 4.2-2.2 5-2.3.8-5.3.5-7.3-1C6.3 7.5 6 5.8 7 4.5ZM8.5 9.2 7 18.5h5l1-8.7M7 18.5V21M9.5 18.5V21M12 18.5V21M7.5 15.5h5',
  pants: 'M7 3h10l1.5 18H14l-2-11-2 11H5.5ZM6.8 6h10.4M12 6v4',
  shoe: 'M7 3h6.5v7.5c1 2 3 2.3 5.5 3 1.5.5 2 1.5 2 3H6c1-4 1.5-9 1-13.5ZM6 16.5h15V20h-8v-1.3h-2V20H6ZM10.5 6.5h3M10.5 9.5h3',
  bag: 'M4 10h16l1 10.5H3ZM8 12.5V7.5a4 4 0 0 1 8 0v5',
  glasses: 'M2.5 10.5h7.5v2.5a3.5 3.5 0 0 1-7.5 0ZM14 10.5h7.5v2.5a3.5 3.5 0 0 1-7.5 0ZM10 11.5c1.2-.9 2.8-.9 4 0M2.5 10.5 4 7M21.5 10.5 20 7',
  chain: 'M4 3.5c.5 8 4 12 8 12s7.5-4 8-12M12 15.5l2 2.5-2 3-2-3Z',
  watch: 'M9 7.5 9.8 2.5h4.4L15 7.5M9 16.5l.8 5h4.4l.8-5M17.5 12a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0ZM12 9v3l2 1.3M17.5 12H19',
};
export const wornIn = (tab: PieceId): string => tab === 'pants' ? S.fabric : S[tab];
/** The piece a tab's options are about: what is worn, or what would go back on. */
export const isGym = () => S.fabric === 'gym', beltOn = () => S.belt !== 'none' && !isGym();
/** What was done to the legs, kept when a different cut is chosen. */
export const legsOf = ({ cuffed, short, shorts, cinched }: Cut) => ({ cuffed, short, shorts, cinched });
export const pieceIn = (tab: PieceId) => wornIn(tab) !== 'none' ? wornIn(tab) : S.last[tab] ?? Object.keys(STYLES[tab])[0];
const ALWAYS_ON: TabId[] = ['pants', 'shoe'];
export const wearPiece = (tab: PieceId, on: boolean) => { if (on === (wornIn(tab) !== 'none')) return; if (!on) S.last = { ...S.last, [tab]: wornIn(tab) }; Object.assign(S, { [tab]: on ? pieceIn(tab) : 'none' }); };
const block = (title: string, body: string) => `<h2>${title}</h2>${body}`;
/** A row of buttons. Each says which setting it changes and to what. */
const choices = (set: string, options: Record<string, string>) => `<div class="row">${Object.entries(options).map(([k, name]) => `<button id="${set}-${k}" data-set="${set}" data-to="${k}">${name}</button>`).join('')}</div>`;
$('tabs').innerHTML = Object.entries(TABS).map(([k, name]) => `<div class="piece" role="presentation"><button role="tab" id="tab-${k}" data-tab="${k}" aria-controls="options"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SYMBOLS[k as TabId]}"/></svg>${name}</button>${ALWAYS_ON.includes(k as TabId) ? '' : `<button role="switch" class="switch" id="on-${k}" data-on="${k}" aria-label="Wear ${name.toLowerCase()}"></button>`}</div>`).join('');
$('wear').innerHTML = `<label for="s-wear">New to worn in<output id="o-wear"></output><input id="s-wear" data-wear type="range" min="0" max="1" step="0.01"></label>`;
$('bar').innerHTML = `<button data-view="0">Front</button><button data-view="1">Side</button><button data-view="2">Back</button>
  <button id="close" data-close>Close-up</button><button id="dark" data-dark>Silhouette</button><button id="live" data-live>Live wrinkles</button>
  <button data-idle="check">Check the fit</button>${Object.entries({ pockets: 'Hands in pockets', hips: 'Hands on hips', crossed: 'Arms crossed', cuff: 'Fix a cuff', watch: 'Check the time', lean: 'Lean on a wall' }).map(([k, name]) => `<button data-idle="${k}" aria-pressed="false">${name}</button>`).join('')}<button data-idle="next">Another pose</button>`;

const colorRow = (set: 'color' | 'beltcolor' | 'sockcolor', item: Item) => `<div class="row colors">${item.colors.map((c, i) => `<button id="${set}-${i}" data-set="${set}" data-to="${c.color}"><span class="dot" style="background:${c.color}"></span>${c.name}</button>`).join('')}<label class="any" for="any-${set}"><input id="any-${set}" type="color">Any color</label></div>`;
/** What the color row changes, where that isn't the whole piece. */
const COLOR_TITLES: Record<string, string> = { glasses: 'Frame color', dress: 'Strap color', diver: 'Dial color', digital: 'Case and strap color' };
export const tabBody = () => {
  const tab = S.tab, id = pieceIn(tab), item = ITEMS[id], out: string[] = [];
  if (wornIn(tab) === 'none') out.push('<p class="off">Switched off. Pick any option to put it on.</p>');
  if (tab === 'pants') out.push(block('Cut', `<div id="cuts">${Object.keys(PRESETS).map(n => `<button id="cut-${n}" data-cut="${n}">${cutIcon({ ...PRESETS[n], short: S.cut.short, shorts: S.cut.shorts })}${n}</button>`).join('')}</div>`));
  if (Object.keys(STYLES[tab]).length > 1) out.push(block(tab === 'glasses' ? 'Frame' : 'Style', choices(tab, STYLES[tab])));
  if (item) {
    if (item.fits) out.push(block('Fit', choices('fit', { slim: 'Slim', regular: 'Regular', boxy: 'Boxy' })));
    if (id === 'oxford') out.push(block('Collar', choices('collar', { down: 'Button-down', camp: 'Camp' })), block('Sleeves', choices('sleeves', { long: 'Long', cuffed: 'Cuffed', short: 'Short' })));
    if (id === 'tee') out.push(block('Sleeves', choices('sleeves', { short: 'Short', long: 'Long' })));
    if (id === 'oxford') out.push(block('Front', choices('front', { buttoned: 'Buttoned', one: '1 undone', two: '2 undone', ralph: 'Ralph tuck', open: 'Open' })));
    if (id === 'scarf') out.push(block('Worn', choices('wrap', { loose: 'Looped', draped: 'Draped', ...(S.outer === 'none' ? {} : { tucked: 'Tucked in' }) /* it takes a jacket to tuck it into */, bundled: 'Bundled up' })));
    if (id in FASTENS) out.push(block('Front', choices('jacketfront', { open: 'Open', closed: FASTENS[id] })));
    if (tab === 'tee' || tab === 'shirt' || id === 'turtleneck') out.push(block('Length', choices('top', id === 'oxford' && S.front === 'open' ? { cropped: TOPS.cropped, regular: TOPS.regular, long: TOPS.long } : id === 'oxford' && S.front === 'ralph' ? { tucked: TOPS.tucked } : id === 'oxford' ? TOPS : { tucked: TOPS.tucked, cropped: TOPS.cropped, regular: TOPS.regular, long: TOPS.long })));
    if (id === 'tee') out.push(block('Print', choices('print', PRINTS)));
    if (item.materials) out.push(block(item.materialsTitle ?? 'Material', choices('material', item.materials)));
    out.push(block(COLOR_TITLES[tab === 'glasses' ? tab : id] ?? 'Color', colorRow('color', item)));
  }
  if (tab === 'pants') out.push(block('Length', (isGym() ? '' : choices('length', { full: 'Full length', shorts: 'Shorts' })) + (S.cut.short ? `<div class="wide"><label for="s-shorts">Shorts inseam<output id="o-shorts"></output><input id="s-shorts" data-shorts type="range" min="${SHORTS_MIN}" max="${SHORTS_MAX}" step="${SHORTS_STEP}"></label></div>` : '')));
  if (tab === 'shoe' && S.shoe !== 'snow') out.push(`<div class="titled"><h2>Socks</h2><button role="switch" class="switch" id="on-sock" data-sock aria-label="Wear socks"></button></div>${S.sockless ? '' : colorRow('sockcolor', ITEMS.sock)}`);
  if (tab === 'pants' && !isGym()) out.push(block('Hem', choices('hem', { plain: 'Plain', cuffed: 'Cuffed', ...(S.fabric === 'cargo' && !S.cut.short ? { cinched: 'Cinched' } : {}) })));
  if (tab === 'pants' && !isGym()) out.push(`<div class="titled"><h2>Belt</h2><button role="switch" class="switch" id="on-belt" data-on="belt" aria-label="Wear belt"></button></div>${S.belt === 'none' ? '' : choices('belt', STYLES.belt) + colorRow('beltcolor', ITEMS[S.belt])}`);
  if (tab === 'pants') out.push(block('Measurements', `<div id="sliders">${SLIDERS.filter(s => !S.cut.short || s.key === 'rise' || s.key === 'thigh').map(s => `<label for="s-${s.key}">${s.name}<output id="o-${s.key}"></output><input id="s-${s.key}" data-key="${s.key}" type="range" min="${s.min}" max="${s.max}" step="${SLIDER_STEP}"></label>`).join('')}</div><div class="row"><button id="pin" data-pin>Pin to compare</button></div>`));
  return out.join('');
};
