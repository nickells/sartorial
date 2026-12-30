// What he is wearing now, and questions about it.
import { smooth } from '../shared/math.ts';
import { TURTLENECK_HEM_Y } from '../shared/body.ts';
import { type CoatId, type CollarId, type FitId, type MidId, type OuterId, type PrintId, type SleevesId, type State, type TopId, type WrapId } from './types.ts';
import { ITEMS, PRESETS, STYLES } from './items.ts';

export const colorOf = (id: string) => S.looks[id]?.color ?? ITEMS[id].colors[0].color;
/** How each jacket and vest does up. */
export const FASTENS: Record<string, string> = { blazer: 'Buttoned', trucker: 'Buttoned', chore: 'Buttoned', barn: 'Buttoned', field: 'Snapped', bomber: 'Zipped', leather: 'Zipped', shearling: 'Zipped', shell: 'Zipped', fleece: 'Zipped', puffer: 'Zipped', rain: 'Zipped', quilted: 'Buttoned', suit: 'Buttoned', fishing: 'Zipped', cardigan: 'Buttoned' };
export const isShut = (id: string) => id in FASTENS && (id === 'cardigan' ? !S.knitOpen : id in STYLES.vest ? S.vestShut : S.jacketShut);
export const PRINTS: Record<PrintId, string> = { none: 'Plain', stripe: 'Striped', ringer: 'Ringer', pocket: 'Pocket', sun: 'Sunset', words: 'Punk band', daisy: 'Daisy', varsity: 'Varsity', mushroom: 'Mushrooms', wave: 'Big wave' };
/** The button-down's collar and sleeves. Until he picks his own, a Hawaiian print comes with a camp collar and short sleeves, and any other fabric with neither. */
const chosenCollar = (): CollarId => S.looks.oxford?.collar ?? (materialOf('oxford') === 'hawaiian' ? 'camp' : 'down');
export const sleevesOf = (id: string): SleevesId => S.looks[id]?.sleeves ?? (id === 'tee' || (id === 'oxford' && materialOf(id) === 'hawaiian') ? 'short' : 'long');
/** Jackets whose collar stands so high or thick that it hides or cuts through a loose loop of scarf. */
export const HIGH_COLLARS: Partial<Record<OuterId, true>> = { shearling: true, shell: true, fleece: true, puffer: true };
/** Jackets and coats with a hood of their own, which is also their only collar. */
export const HOODED: Partial<Record<OuterId | CoatId, true>> = { rain: true, parka: true };
/** Until he picks a way to wear it, a scarf is bundled up inside a high collar or a zipped hooded jacket, and hangs loose with anything else. It can only be tucked into a jacket that is done up, and there is no room in one for it to hang down. */
export const wrapOf = (): WrapId => {
  const shut = isShut(S.outer), chosen = S.looks.scarf?.wrap ?? (S.outer in HIGH_COLLARS || (S.outer in HOODED && shut) ? 'bundled' : 'loose');
  return chosen === 'draped' && shut ? 'tucked' : chosen === 'tucked' && !shut ? 'bundled' : chosen;
};
export const printOf = (id: string): PrintId => { const print = S.looks[id]?.print; return print && print in PRINTS ? print : 'none'; }; // a saved outfit may have a print that has since been removed
export const fitOf = (id: string): FitId => S.looks[id]?.fit ?? 'regular';
export const materialOf = (id: string) => { const all = Object.keys(ITEMS[id].materials ?? { '': '' }), chosen = S.looks[id]?.material; return chosen && all.includes(chosen) ? chosen : all[0]; }; // a saved material may no longer exist
/** Whether he holds an open umbrella over his head. A closed one hangs from his hand like a bag. */
export const umbrellaUp = () => S.bag === 'umbrella' && materialOf('umbrella') === 'open';
/** Extra room each fit adds, in inches: at the waist, through the sleeve, and how straight the sides hang (0 to 1). */
export const FITS: Record<FitId, { waist: number; arm: number; hang: number }> = { slim: { waist: -0.55, arm: -0.14, hang: 0 }, regular: { waist: 0, arm: 0, hang: 0.25 }, boxy: { waist: 0.3, arm: 0.32, hang: 0.8 } };
export const TOPS: Record<TopId, string> = { tucked: 'Tucked in', cropped: 'Cropped', regular: 'Regular', long: 'Long' };

export const S: State = { cut: { ...PRESETS.Wide }, preset: 'Wide', fabric: 'raw', shoe: 'sneaker', belt: 'strap', tee: 'none', shirt: 'oxford', front: 'buttoned', jacketShut: false, vestShut: false, knitOpen: false, mid: 'none', vest: 'none', outer: 'none', coat: 'none', scarf: 'none', hat: 'none', bag: 'none', glasses: 'none', chain: 'none', watch: 'none', dark: false, live: true, close: false, tab: 'shirt', last: {}, looks: {}, wear: 0.55, pinned: null, outfit: '', scheme: '', sockless: false };

export let longBefore = false; // whether he wore full-length pants before the gym shorts, to go back to
export const setLongBefore = (to: typeof longBefore) => { longBefore = to; };

/** Which shirts can be seen. A turtleneck replaces both, and a pullover holds the button-down shut. */
/** A suit vest is cut close, so it goes under a cardigan, and is not worn with a chunky pullover at all. */
export const vestInside = () => S.vest === 'suit' && S.mid === 'cardigan', tooChunky = (mid: MidId | undefined) => mid === 'crewneck' || mid === 'fisherman' || mid === 'hoodie';
export const inPullover = () => S.mid === 'crewneck' || S.mid === 'fisherman' || S.mid === 'hoodie';
export const ALL_BUT_ONE = 9; // buttons undone in a Ralph tuck
/** A tie buttons any collar up. */
export const collarOf = (): CollarId => S.scarf === 'tie' ? 'down' : chosenCollar();
/** Whether a camp collar shows: no top button, and a front that folds back flat into small lapels. A pullover holds it shut like any other shirt. */
export const campCollar = () => S.shirt !== 'none' && collarOf() === 'camp' && S.mid !== 'turtleneck' && !inPullover();
/** A camp collar needs room to fold out, so a quilted vest over one is worn with its top snap undone. */
export const topSnapUndone = () => S.vest === 'quilted' && isShut('quilted') && campCollar();
export const shirtsSeen = () => {
  const turtle = S.mid === 'turtleneck', oxford = S.shirt !== 'none' && !turtle, open = oxford && S.front === 'open' && !inPullover();
  const undone = oxford && !inPullover() ? { buttoned: 0, one: 1, two: 2, ralph: ALL_BUT_ONE, open: 0 }[S.front] + (campCollar() && !open && S.front !== 'ralph' ? 1 : 0) : 0; // buttons undone at the neck. A camp collar never has the top one
  return { turtle, oxford, open, undone, tee: S.tee !== 'none' && !turtle && (!oxford || open || undone > 0) };
};
/** How creased the button-down is, from freshly ironed (0) to slept in (1). It moves in steps, because each one rebuilds the shirt. */
export const CREASE_STEPS = 8, creased = () => Math.round(smooth(0, 1, S.wear) * CREASE_STEPS) / CREASE_STEPS;
/** How long a shirt or turtleneck is worn. An open button-down cannot be tucked in, so it hangs long instead. */
/** The turtleneck's ribbing is drawn at a set height, so its regular and long hems stay within that. */
export const turtleneckEnd = (other: number) => { const top = topOf('turtleneck'), LONG = 35; return top === 'regular' ? TURTLENECK_HEM_Y : top === 'long' ? LONG : other; };
export const topOf = (id: string): TopId => { const chosen = S.looks[id]?.top, top = chosen && chosen in TOPS ? chosen : 'tucked'; /* an outfit saved by an older version may have a part tuck */ if (id in STYLES.tee && shirtsSeen().undone) return 'tucked'; if (id === 'oxford' && S.front === 'ralph') return 'tucked'; return id === 'oxford' && S.front === 'open' && top === 'tucked' ? 'long' : top; };
