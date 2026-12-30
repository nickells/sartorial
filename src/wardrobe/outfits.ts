// Ready-made outfits, and a randomizer.
import { rgb } from '../shared/color.ts';
import { type FabricId, type FitId, type HatId, type LensId, type Look, type OuterId, type PieceId, type State, type TopId, type WrapId } from './types.ts';
import { FELT_HATS, ITEMS, type Option, PRESETS, STYLES } from './items.ts';
import { HIGH_COLLARS, HOODED, S, setLongBefore, tooChunky } from './state.ts';
import { COLD, type Day, FREEZING, HOT, SEASON_COLORS, SHORTS_FROM, WARM } from './weather.ts';
import { ROOMY_THIGH } from './fit.ts';
import { CROP_HEM_Y, RISE_BASE_Y } from '../shared/body.ts';

export interface Outfit extends Partial<Omit<State, 'cut' | 'looks'>> { cut: string; cuffed?: boolean; short?: boolean; shorts?: number; cinched?: boolean; /** Lifts the waistband above where the cut puts it. */ rise?: number; looks: Record<string, Look> }
/** One of a piece's own colors, by name. */
export const tone = (id: string, name: string) => ITEMS[id].colors.find(c => c.name === name)!.color;
const look = (id: string, name: string, more: Look = {}): Record<string, Look> => ({ [id]: { ...more, color: tone(id, name) } });
export const OUTFITS: Record<string, Outfit> = {
  Heritage: { cut: 'Straight', cuffed: true, fabric: 'raw', shoe: 'boot', belt: 'strap', shirt: 'oxford', outer: 'chore', hat: 'beanie', wear: 0.75,
    looks: { ...look('raw', 'Indigo'), ...look('boot', 'Brown'), ...look('strap', 'Brown'), ...look('oxford', 'White', { material: 'chambray' }), ...look('chore', 'Tan'), ...look('beanie', 'Rust') } },
  Streetwear: { cut: 'Baggy', fabric: 'washed', shoe: 'runner', tee: 'tee', outer: 'puffer', hat: 'cap', chain: 'links', wear: 0.4,
    looks: { ...look('washed', 'Grey'), ...look('runner', 'White'), ...look('tee', 'White', { fit: 'boxy', top: 'regular', print: 'daisy' }), ...look('puffer', 'Black', { fit: 'boxy' }), ...look('cap', 'Green'), ...look('links', 'Silver') } },
  Gorpcore: { cut: 'Tapered', fabric: 'cargo', shoe: 'runner', belt: 'web', tee: 'tee', vest: 'quilted', outer: 'rain', hat: 'beanie', bag: 'backpack', glasses: 'wrap', wear: 0.35,
    looks: { ...look('cargo', 'Khaki', { material: 'nylon' }), ...look('runner', 'Grey'), ...look('web', 'Olive'), ...look('tee', 'Cream', { top: 'tucked' }), ...look('quilted', 'Olive'), ...look('rain', 'Orange'), ...look('beanie', 'Mustard'), ...look('backpack', 'Olive'), ...look('wrap', 'Silver') } },
  Techwear: { cut: 'Tapered', cinched: true, fabric: 'cargo', shoe: 'runner', mid: 'turtleneck', outer: 'rain', jacketShut: true, bag: 'crossbody', glasses: 'wrap', wear: 0.05,
    looks: { ...look('cargo', 'Black', { material: 'nylon' }), ...look('runner', 'Black'), ...look('turtleneck', 'Black'), ...look('rain', 'Black'), ...look('crossbody', 'Black'), ...look('wrap', 'Black', { material: 'dark' }) } },
  Cityboy: { cut: 'Wide', fabric: 'chino', shoe: 'loafer', shirt: 'oxford', mid: 'cardigan', hat: 'cap', bag: 'tote', glasses: 'round', wear: 0.3,
    looks: { ...look('chino', 'Khaki'), ...look('loafer', 'Black'), ...look('oxford', 'Blue', { fit: 'boxy', top: 'long' }), ...look('cardigan', 'Navy', { fit: 'boxy' }), ...look('cap', 'Cream'), ...look('tote', 'Natural'), ...look('round', 'Gold') } },
};
const BARE: Partial<State> = { belt: 'none', tee: 'none', shirt: 'none', front: 'buttoned', jacketShut: false, vestShut: false, knitOpen: false, mid: 'none', vest: 'none', outer: 'none', coat: 'none', scarf: 'none', hat: 'none', bag: 'none', glasses: 'none', chain: 'none', watch: 'none', pinned: null, outfit: '', scheme: '' };
export const KEEP_OUTFITS = 30, earlier: Partial<State>[] = []; // what he wore before, so a good one is never lost to one press too many
/** An outfit as the page keeps it, with everything it leaves out taken off. */
export const stateOf = ({ cut, cuffed, short, shorts, cinched, rise, looks, ...rest }: Outfit): Partial<State> => ({ ...BARE, sockless: rest.shoe === 'loafer', ...rest, cut: { ...PRESETS[cut], cuffed, short, shorts, cinched, ...(rise && { rise }) }, preset: rise ? '' : cut, looks, close: false });
export const putOn = (o: Outfit) => {
  const { tab: _tab, close: _close, dark: _dark, live: _live, ...before } = S; earlier.push(structuredClone(before)); if (earlier.length > KEEP_OUTFITS) earlier.shift();
  setLongBefore(false); Object.assign(S, stateOf(o), { looks: { ...S.looks, ...o.looks } });
};

export const pick = <T,>(all: readonly T[]) => all[Math.floor(Math.random() * all.length)];
const chance = (odds: number) => Math.random() < odds;
/** Hue in degrees, plus strength and lightness from 0 to 1. */
export const hueOf = (hex: string) => {
  const [red, green, blue] = rgb(hex).map(v => v / 255), high = Math.max(red, green, blue), strong = high - Math.min(red, green, blue);
  const hue = !strong ? 0 : high === red ? ((green - blue) / strong + 6) % 6 : high === green ? (blue - red) / strong + 2 : (red - green) / strong + 4;
  return { hue: hue * 60, strong, light: 0.3 * red + 0.59 * green + 0.11 * blue };
};
const hueGap = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
/** Colors that go with anything: greys, near-blacks, and the quiet browns, tans, olives and navies most wardrobes are built on. */
const isNeutral = (hex: string) => {
  const { hue, strong, light } = hueOf(hex);
  if (hue > 80 && hue < 200 && strong > 0.07 && light > 0.13) return false; // even a dull green reads as green
  return strong < 0.14 || light < 0.17 || (hue > 18 && hue < 75 && strong < 0.34 && light < 0.85) || (hue > 205 && hue < 240 && strong < 0.24);
};
type Mood = 'warm' | 'cool';
/** Patterns loud enough to fight with each other, by piece. For a T-shirt these are its prints. Fine ones, like a thin stripe or a dotted tie, go with anything. */
const BOLD: Record<string, string[]> = { tee: ['stripe', 'sun', 'words', 'daisy', 'varsity', 'mushroom', 'wave'], oxford: ['flannel', 'wide', 'paisley', 'hawaiian'], tie: ['paisley'], scarf: ['check', 'paisley'], fleece: ['mountains', 'zigzag', 'nineties'], mackinaw: ['buffalo'] };
/** What a piece wears instead when something else has the bold pattern. */
const CALM: Record<string, Look> = { tee: { print: 'none' }, oxford: { material: 'oxford' }, tie: { material: 'silk' }, scarf: { material: 'lambswool' }, fleece: { material: 'plain' }, mackinaw: { material: 'plain' } };
/** Invents an outfit: picks pieces that make sense together for the weather, then colors them to a simple rule. Without a day to dress for, it makes the weather up. */
export const invent = (day?: Day): Outfit => {
  const cold = day ? day.low < COLD || (day.low < WARM && chance(0.5)) : chance(0.6), wild = chance(0.35); // wild outfits mix more, and wear bigger shapes
  const short = !cold && (day ? day.low >= SHORTS_FROM && !day.snow && chance(day.low >= HOT ? 0.65 : 0.3) : chance(0.4)), fabric = pick<FabricId>(['raw', 'washed', 'chino', 'cargo', ...(short ? ['gym' as const, 'gym' as const] : day && day.low >= HOT ? [] : ['wool' as const]), ...(cold ? ['corduroy' as const] : [])]);
  const cut = short ? pick(['Straight', 'Wide', 'Baggy']) : pick(fabric === 'cargo' ? ['Straight', 'Tapered', 'Wide', 'Baggy'] : fabric === 'wool' ? ['Straight', 'Tapered', 'Wide', 'Barrel'] : Object.keys(PRESETS)), roomy = PRESETS[cut].thigh > ROOMY_THIGH - 0.1;
  const o: Outfit = { cut, short, shorts: short ? pick(fabric === 'gym' ? [5, 7, 9] : [5.5, 7, 8.5, 10]) : undefined, fabric, shoe: 'sneaker', looks: {}, wear: 0.1 + Math.random() * 0.75 };
  const set = (id: string, change: Look) => { o.looks[id] = { ...o.looks[id], ...change }; };
  // Closest to the body first
  const base = pick(cold ? ['tee', 'shirt', 'shirt', 'turtleneck'] : ['tee', 'tee', 'shirt', 'open']);
  if (base === 'tee' || base === 'open') { o.tee = 'tee'; set('tee', { print: chance(wild ? 0.6 : 0.2) ? pick(['stripe', 'ringer', 'pocket', 'sun', 'words', 'daisy', 'varsity', 'mushroom', 'wave'] as const) : chance(0.3) ? pick(['stripe', 'pocket'] as const) : 'none', sleeves: chance(cold ? 0.4 : 0.12) ? 'long' : 'short' }); if (!cold && chance(0.25)) o.tee = 'tank'; }
  if (base === 'shirt' || base === 'open') { o.shirt = 'oxford'; o.front = base === 'open' ? 'open' : 'buttoned'; set('oxford', { material: pick(cold ? ['oxford', 'flannel', 'flannel', 'chambray', 'stripe', 'wide', 'paisley', ...(fabric === 'corduroy' ? [] : ['corduroy'])] : ['oxford', 'linen', 'chambray', 'stripe', 'wide', 'paisley', 'hawaiian', 'hawaiian']) }); if (o.looks.oxford.material !== 'hawaiian') set('oxford', pick<Look>(cold ? [{}, {}, {}, { sleeves: 'cuffed' }] : [{}, { sleeves: 'cuffed' }, { sleeves: 'cuffed' }, { sleeves: 'short' }, { sleeves: 'short', collar: 'camp' }])); }
  if (base === 'turtleneck') { o.mid = 'turtleneck'; set('turtleneck', { material: pick(['merino', 'cashmere']) }); }
  else if (base !== 'open' && chance(cold ? 0.6 : 0.15)) o.mid = pick(base === 'tee' ? ['hoodie', 'hoodie', 'cardigan', 'crewneck', 'fisherman'] as const : ['cardigan', 'crewneck', 'fisherman', 'hoodie'] as const);
  if (chance(cold ? 0.85 : 0.2)) {
    const layer = pick(cold ? ['jacket', 'jacket', 'jacket', 'coat', 'both', 'vest'] : ['jacket', 'vest']);
    const tailored = fabric !== 'cargo' && fabric !== 'gym' ? ['blazer', 'blazer'] as const : [];
    if (layer === 'jacket') o.outer = pick([...tailored, ...(cold ? ['trucker', 'chore', 'barn', 'field', 'bomber', 'leather', 'shearling', 'shell', 'fleece', 'fleece', 'puffer', 'rain'] as const : ['trucker', 'chore', 'bomber', 'shell', 'rain'] as const)]);
    if (layer === 'both') o.outer = pick([...tailored, 'trucker', 'bomber', 'leather'] as const);
    if (o.outer === 'trucker' && chance(0.35)) set('trucker', { material: 'suede', color: tone('trucker', pick(['Tan', 'Chocolate'])) });
    if (o.outer === 'fleece') set('fleece', { material: pick(['mountains', 'zigzag', 'nineties']) });
    if (o.outer === 'blazer') set('blazer', { material: pick(['wool', 'wool', 'tweed', ...(fabric === 'corduroy' || o.looks.oxford?.material === 'corduroy' ? [] : ['corduroy'])]) });
    if (layer === 'coat' || layer === 'both') { o.coat = pick(['overcoat', 'duster', 'parka', 'mackinaw'] as const); set('overcoat', { material: pick(['melton', 'melton', 'herringbone']) }); }
    if (layer === 'vest') { o.vest = pick(['quilted', 'fishing', ...(tooChunky(o.mid) ? [] : tailored.slice(1).map(() => 'suit' as const))] as const); o.vestShut = o.vest === 'suit' || chance(0.4); }
    if (layer === 'jacket' && o.outer === 'blazer' && base === 'shirt' && !o.mid && chance(0.4)) { // a three-piece: the vest matches the blazer
      const cloth = { material: o.looks.blazer!.material, color: tone('blazer', pick(['Navy', 'Charcoal', 'Grey', 'Brown'])) }; o.vest = 'suit'; o.vestShut = true; set('suit', cloth); set('blazer', cloth);
    }
    o.jacketShut = layer === 'jacket' && chance(0.25);
  }
  if (day) dressFor(day);
  if (o.coat === 'parka') set('parka', { material: day?.wet || day?.snow || fabric === 'corduroy' || o.looks.oxford?.material === 'corduroy' ? 'nylon' : pick(['nylon', 'corduroy']) });
  if (o.coat === 'mackinaw' && chance(0.6)) set('mackinaw', { material: 'buffalo', color: tone('mackinaw', pick(['Red', 'Red', 'Forest', 'Cream'])) });
  /** Adds and takes off layers until they suit the day. */
  function dressFor({ low, wet, snow }: Day) {
    const jacket = (id: OuterId) => { if (o.vest === 'suit') { delete o.vest; delete o.looks.suit; } delete o.looks[o.outer!]; o.outer = id; if (id === 'fleece') set('fleece', { material: pick(['mountains', 'zigzag', 'nineties']) }); if (id === 'barn' && wet) set('barn', { material: 'waxed' }); };
    if (low >= HOT) { delete o.mid; delete o.outer; delete o.coat; delete o.vest; o.jacketShut = false; if (o.tee === 'tee') set('tee', { sleeves: 'short' }); if (o.shirt) set('oxford', { sleeves: pick(['cuffed', 'short'] as const) }); }
    else if (low >= WARM) { delete o.coat; if (o.outer && o.mid) delete o.mid; if (o.mid === 'fisherman') o.mid = 'cardigan'; }
    else if (low >= COLD) {
      const TOO_WARM: Partial<Record<OuterId, true>> = { puffer: true, shearling: true }; if (o.coat === 'parka' || o.coat === 'mackinaw') o.coat = 'overcoat';
      if (o.outer && o.outer in TOO_WARM) jacket(pick(['bomber', 'leather', 'field'] as const));
      if (!o.mid && !o.outer && !o.coat && !o.vest) jacket(pick(['trucker', 'chore', 'bomber', 'field', 'leather', 'fleece'] as const));
    } else {
      const WARM_JACKETS: OuterId[] = ['puffer', 'shearling', 'barn', 'fleece'], freezing = low < FREEZING, warmOn = () => !!o.coat || WARM_JACKETS.includes(o.outer!);
      if (o.coat === 'duster' && freezing) o.coat = 'overcoat';
      if (!warmOn() && (freezing || !o.outer)) { if (o.outer === 'blazer') o.coat = 'overcoat'; else if (chance(freezing ? 0.4 : 0.15)) o.coat = pick(['parka', 'mackinaw'] as const); else jacket(pick(freezing ? ['puffer', 'shearling', 'barn'] as const : [...WARM_JACKETS, 'field', 'leather'])); }
      if (!o.mid && (freezing || !warmOn())) o.mid = pick(o.vest === 'suit' ? ['cardigan'] as const : o.shirt ? ['cardigan', 'crewneck', 'fisherman'] as const : ['hoodie', 'crewneck', 'fisherman'] as const);
      o.jacketShut = !o.coat && chance(freezing ? 0.75 : 0.4);
    }
    if (wet && !snow && (low < HOT || chance(0.5))) { delete o.coat; jacket(pick(['rain', 'rain', 'rain', low < WARM ? 'barn' : 'shell', low < COLD ? 'puffer' : 'shell'] as const)); o.jacketShut = chance(0.6); }
  }
  // Shape: one roomy half is easy, two is a choice. Nothing goes baggy underneath something slim.
  const topFit: FitId = wild || (!roomy && chance(0.35)) ? 'boxy' : !roomy && chance(0.2) ? 'slim' : 'regular';
  for (const id of [o.tee, o.shirt, o.mid]) if (id && id !== 'none' && ITEMS[id].fits) set(id, { fit: topFit });
  for (const id of [o.vest, o.outer, o.coat]) if (id && id !== 'none') set(id, { fit: topFit === 'boxy' && chance(0.6) ? 'boxy' : 'regular' });
  const length: TopId = fabric === 'cargo' || fabric === 'gym' || !roomy && chance(0.5) ? 'regular' : topFit === 'boxy' && chance(0.4) ? 'cropped' : 'tucked';
  for (const id of ['tee', 'tank', 'oxford', 'turtleneck']) set(id, { top: id === 'oxford' && o.front === 'open' ? pick(['regular', 'long'] as const) : length });
  if (length === 'tucked') o.belt = fabric === 'cargo' ? 'web' : chance(0.75) ? 'strap' : 'none';
  // Shoes to suit the legs
  const rough = o.outer === 'rain' || o.outer === 'puffer' || o.coat === 'parka' || o.outer === 'barn' || o.coat === 'mackinaw';
  o.shoe = fabric === 'gym' ? pick(['runner', 'runner', 'sneaker'] as const) : short ? pick(['sneaker', 'runner', 'loafer'] as const) : fabric === 'cargo' ? pick(['runner', 'runner', 'sneaker', 'boot'] as const) : fabric === 'wool' ? pick(['loafer', 'chelsea', 'sneaker', 'runner'] as const)
    : cut === 'Skinny' || cut === 'Flare' ? pick(['chelsea', 'chelsea', 'boot'] as const) : cold && rough && chance(0.3) ? 'snow' : pick(['sneaker', 'runner', 'loafer', 'boot', 'boot', 'chelsea'] as const);
  if (day?.snow) o.shoe = pick(['snow', 'snow', 'boot'] as const); else if (day && o.shoe === 'snow') o.shoe = 'boot';
  if (day?.wet) o.shoe = short ? 'runner' : pick(['boot', 'chelsea', 'runner'] as const);
  if (o.shoe !== 'runner' && o.shoe !== 'sneaker') set(o.shoe, { material: pick(['leather', 'leather', 'suede']) });
  if ((day?.wet || day?.snow) && o.looks[o.shoe!]?.material) set(o.shoe!, { material: 'leather' });
  o.cinched = fabric === 'cargo' && !short && o.shoe === 'runner' && chance(0.4);
  o.cuffed = !o.cinched && fabric !== 'wool' && fabric !== 'cargo' && fabric !== 'gym' && cut !== 'Flare' && chance(o.shoe === 'boot' || o.shoe === 'loafer' ? 0.5 : 0.2);
  if (fabric === 'cargo') set('cargo', { material: pick(['cotton', 'nylon']) });
  // Finishing touches: a couple, not all of them
  const western = o.shoe === 'boot' && (o.outer === 'trucker' || o.outer === 'leather' || o.looks.oxford?.material === 'flannel'), dressy = o.coat === 'overcoat' || o.outer === 'blazer' || fabric === 'wool';
  if (base === 'shirt' && dressy && o.mid !== 'hoodie' && chance(0.5)) { o.scarf = 'tie'; set('tie', { material: pick(['silk', 'stripe', 'dot', 'paisley', 'knit']) }); set('oxford', { top: 'tucked', material: pick(['oxford', 'oxford', 'chambray', 'stripe']), sleeves: 'long' }); }
  if (base === 'shirt' && o.scarf !== 'tie' && (o.front ?? 'buttoned') === 'buttoned') { if (chance(0.4)) o.front = pick(['one', 'one', 'two'] as const); }
  if (o.front === 'open' && !o.mid && length === 'tucked' && chance(0.4)) o.front = 'ralph';
  const hatOn = () => { o.hat = western && chance(0.6) ? pick(['cowboy', 'cowboy', 'openroad'] as const) : dressy && chance(0.5) ? pick(['fedora', 'openroad', 'widebrim'] as const) : cold ? pick(['beanie', 'beanie', 'cap'] as const) : pick(['cap', 'bucket'] as const); if (!cold && FELT_HATS[o.hat]) set(o.hat, { material: 'straw', color: tone(o.hat, 'Natural straw') }); };
  const bagOn = () => { o.bag = pick(rough || fabric === 'cargo' ? ['backpack', 'crossbody', 'sling', 'messenger'] as const : dressy ? ['briefcase', 'messenger', 'tote'] as const : ['tote', 'crossbody', 'backpack', 'messenger', 'sling'] as const); };
  const glassesOn = () => { o.glasses = fabric === 'cargo' || o.outer === 'shell' ? pick(['wrap', 'wrap', 'shades'] as const) : pick(['round', 'shades', 'club', 'aviator'] as const); const lens: LensId[] = { round: ['clear', 'clear', 'yellow', 'rose', 'blue', 'dark'], shades: ['dark', 'dark', 'green', 'brown'], club: ['green', 'dark', 'brown', 'clear'], aviator: ['green', 'brown', 'yellow', 'rose', 'mirror'], wrap: ['mirror', 'fire', 'dark', 'blue'] }[o.glasses] as LensId[]; set(o.glasses, { material: pick(lens) }); };
  /** Ways to wear a scarf with what he has on. One repeated is likelier. */
  const wraps = (): WrapId[] => {
    const outer = o.outer ?? 'none', hooded = outer in HOODED || (o.coat ?? 'none') in HOODED, snug = o.mid === 'hoodie' || hooded || outer in HIGH_COLLARS; // no room for a loose one
    if (o.outer && o.jacketShut) return hooded || (outer in HIGH_COLLARS && outer !== 'shearling') ? ['bundled'] /* its collar would hide any other */ : snug ? ['tucked', 'tucked', 'tucked', 'bundled'] : ['tucked', 'tucked', 'tucked', 'loose', 'loose', 'bundled'];
    return snug ? ['draped', 'draped', 'draped', 'bundled'] : o.outer || o.coat ? ['draped', 'draped', 'draped', 'loose', 'loose', 'loose', 'bundled'] : ['loose', 'loose', 'loose', 'draped', 'bundled'];
  };
  const PAISLEY_SCARF = 0.06; // it is loud, so it's a rare one
  const neckOn = () => { if (cold && o.scarf !== 'tie') { o.scarf = 'scarf'; set('scarf', { material: chance(PAISLEY_SCARF) ? 'paisley' : pick(['lambswool', 'check', 'rib']), wrap: pick(wraps()) }); } else if (o.tee && !o.jacketShut) o.chain = pick(['links', 'pearls'] as const); };
  const extras = [hatOn, bagOn, glassesOn, neckOn];
  for (let left = wild ? 3 : pick([1, 2, 2]); left > 0; left--) extras.splice(Math.floor(Math.random() * extras.length), 1)[0]();

  if (day) {
    const { low, wet, snow, sunny } = day, SCARF_BELOW = 50;
    if (!o.hat && !wet && !snow && (low < COLD ? chance(low < FREEZING ? 0.7 : 0.4) : sunny && low >= WARM ? chance(0.4) : false)) hatOn();
    if (o.hat && (wet || snow || low < WARM) && o.looks[o.hat]?.material === 'straw') { if (wet || snow) o.hat = 'cap'; else delete o.looks[o.hat]; }
    // Something always keeps the rain or snow off his head: a hat that can get wet, or an umbrella. A felt hat is fine in snow
    const RAIN_HATS: HatId[] = low < COLD ? ['beanie', 'cap'] : ['bucket', 'bucket', 'cap'], HAT_IN_RAIN = 0.4, HAT_IN_SNOW = 0.75;
    if (wet && o.hat && FELT_HATS[o.hat]) { delete o.looks[o.hat]; o.hat = pick(RAIN_HATS); }
    if ((wet || snow) && !o.hat) { if (chance(snow ? HAT_IN_SNOW : HAT_IN_RAIN)) o.hat = snow ? 'beanie' : pick(RAIN_HATS); else { o.bag = 'umbrella'; set('umbrella', { material: day.falling ? 'open' : 'closed' }); } }
    if (o.scarf === 'scarf' && low >= SCARF_BELOW) delete o.scarf;
    if (!o.scarf && low < COLD && chance(low < FREEZING ? 0.65 : 0.35)) neckOn();
    // Dark lenses only when there is sun to keep out
    if (sunny) { if (!o.glasses && chance(0.45)) glassesOn(); if (o.glasses && (o.looks[o.glasses]?.material ?? 'clear') === 'clear') set(o.glasses, { material: 'dark' }); }
    else if (o.glasses) { if (chance(0.4)) { o.glasses = 'round'; set('round', { material: 'clear' }); } else delete o.glasses; }
  }

  if (chance(0.3)) o.watch = dressy ? 'dress' : pick(['dress', 'diver', 'digital'] as const);

  // One bold pattern is plenty. A patterned fleece always keeps its own, and once in a while he gets away with two
  const MIX_ANYWAY = 0.07, teeHidden = o.mid === 'turtleneck' || tooChunky(o.mid), bold = [o.tee, o.shirt, o.scarf, o.outer, o.coat].filter((id): id is NonNullable<typeof id> => !!id && id in BOLD && !(id === 'tee' && teeHidden) && BOLD[id].includes((id === 'tee' ? o.looks[id].print : o.looks[id].material) ?? ''));
  if (bold.length > 1 && !chance(MIX_ANYWAY)) { const star = bold.find(id => id === 'fleece') ?? pick(bold); for (const id of bold) if (id !== star) set(id, CALM[id]); }
  // Stripes on stripes always fight, even when the shirt's are thin
  if (o.tee && o.shirt && o.looks[o.tee].print === 'stripe' && ['stripe', 'wide'].includes(o.looks[o.shirt].material ?? '')) set(o.tee, CALM.tee);

  // Colors. Everything starts neutral; the rule decides how many pieces may be something else, and which hues.
  const { mood, rule } = { mood: pick<Mood>(['warm', 'cool']), rule: pick(['quiet', 'quiet', 'pop', 'pop', 'pop', 'near', 'opposite']) };
  const lean = day?.lean, inSeason = (c: Option) => !!lean && SEASON_COLORS[lean.season].includes(c.name), SEASON_ODDS = 0.6, SEASON_BONUS = 0.2; // how much spring and fall sway the colors at their height
  const worn = [o.tee, o.shirt, o.mid, o.vest, o.outer, o.coat, o.scarf, o.fabric, o.shoe, o.hat, o.bag].filter((id): id is NonNullable<typeof id> => !!id && id !== 'none') as string[];
  const DENIM = ['raw', 'washed', 'trucker'], CLASSICS = ['Brown', 'Tan', 'Camel'], BROWNS = ['Tan', 'Chocolate'], /* for suede and corduroy, not plain shirts or denim */ SMALL = ['tee', 'scarf', 'tie', 'beanie', 'cap', 'bucket', 'crossbody', 'sling', 'tote', 'backpack', 'umbrella', 'sneaker', 'runner', 'cardigan', 'crewneck', 'hoodie'];
  const brights = (id: string) => DENIM.includes(id) ? [] : ITEMS[id].colors.filter(c => !isNeutral(c.color) && !CLASSICS.includes(c.name));
  const accents: { id: string; option: Option }[] = [];
  if (rule !== 'quiet') {
    const lead = pick(worn.filter(id => brights(id).length && !o.looks[id]?.color));
    if (lead) {
      const seasonal = brights(lead).filter(inSeason), option = pick(lean && seasonal.length && chance(SEASON_ODDS * lean.strength) ? seasonal : brights(lead)), { hue } = hueOf(option.color); accents.push({ id: lead, option });
      const [low, high] = { pop: [0, 0], near: [12, 50], opposite: [145, 180] }[rule] ?? [0, 0];
      const partners = high ? worn.filter(id => id !== lead && SMALL.includes(id)).flatMap(id => brights(id).filter(c => { const gap = hueGap(hue, hueOf(c.color).hue); return gap >= low && gap <= high; }).map(c => ({ id, option: c }))) : [];
      if (partners.length) accents.push(pick(partners));
    }
  }
  for (const { id, option } of accents) set(id, { color: option.color });
  /** How well a neutral sits against the pieces it touches: clearly lighter or darker is good, nearly matching is not. */
  const suits = (color: string, beside: string[]) => {
    const { hue, strong, light } = hueOf(color), brown = strong > 0.12 && hue > 10 && hue < 60, black = light < 0.17 && strong < 0.08;
    let score = Math.random() * 0.5 + (mood === 'warm' ? (brown ? 0.25 : black ? -0.2 : 0) : brown ? -0.25 : 0.1);
    for (const other of beside) { const gap = Math.abs(light - hueOf(other).light); score += gap < 0.06 ? (color === other ? 0 : -0.5) : gap < 0.12 ? -0.1 : Math.min(gap, 0.4) * 0.8; }
    return score;
  };
  const layered = worn.filter(id => id !== o.shoe && id !== o.hat && id !== o.bag);
  const dye = (id: string) => {
    const at = layered.indexOf(id), beside = (at < 0 ? [o.fabric!] : [layered[at - 1], layered[at + 1]]).map(k => k && o.looks[k]?.color).filter((c): c is string => !!c);
    const quiet = DENIM.includes(id) ? ITEMS[id].colors.filter(c => !BROWNS.includes(c.name)) : ITEMS[id].colors.filter(c => (isNeutral(c.color) || CLASSICS.includes(c.name)) && !(id === 'oxford' && BROWNS.includes(c.name) && o.looks.oxford.material !== 'corduroy')), from = quiet.length ? quiet : [...ITEMS[id].colors].sort((a, b) => hueOf(a.color).strong - hueOf(b.color).strong).slice(0, 1);
    set(id, { color: from.map(c => ({ c, score: suits(c.color, beside) + (lean && inSeason(c) ? SEASON_BONUS * lean.strength : 0) })).sort((a, b) => b.score - a.score)[0].c.color });
  };
  for (const id of worn) if (!o.looks[id]?.color) dye(id);
  // Socks stay quiet, or now and then pick up the accent
  if (o.shoe === 'loafer') o.sockless = short || (chance(0.5) && !(day && day.low < WARM));
  const echo = accents.length && chance(0.3) ? ITEMS.sock.colors.filter(c => !isNeutral(c.color) && hueGap(hueOf(c.color).hue, hueOf(accents[0].option.color).hue) < 25)[0] : undefined;
  set('sock', { color: (echo ?? pick(ITEMS.sock.colors.filter(c => isNeutral(c.color)))).color });
  // Leather matches leather, and metal matches metal
  const brownShoe = o.shoe !== 'sneaker' && o.shoe !== 'runner' && hueOf(o.looks[o.shoe!].color!).light > 0.16;
  set('strap', { color: tone('strap', brownShoe ? 'Brown' : 'Black') }); set('dress', { color: tone('dress', brownShoe ? 'Brown' : 'Black') }); set('web', { color: tone('web', mood === 'warm' ? 'Olive' : 'Black') });
  const metal = mood === 'warm' ? 'Gold' : 'Silver'; for (const id of ['round', 'aviator']) set(id, { color: tone(id, metal) }); set('links', { color: tone('links', metal) }); set('pearls', { color: tone('pearls', 'Pearl') });
  for (const id of ['shades', 'club']) set(id, { color: tone(id, mood === 'warm' ? 'Tortoise' : 'Black') }); set('wrap', { color: tone('wrap', mood === 'warm' ? 'Black' : 'Silver') });
  // A last look in the mirror. Only the piece that is off gets swapped, and now and then he wears it anyway
  const WEAR_IT_ANYWAY = 0.15, off = (clash: boolean) => clash && !chance(WEAR_IT_ANYWAY), calm = (id: string) => { delete o.looks[id].color; dye(id); };
  const brim = !!o.hat && !!FELT_HATS[o.hat], sporty = (o.hat === 'cowboy' || !o.coat) && o.scarf !== 'tie' && (o.mid === 'hoodie' || o.outer === 'shell' || fabric === 'cargo'); // a coat or a tie carries any but a cowboy hat
  if (off(brim && sporty)) { o.hat = cold ? 'beanie' : 'cap'; dye(o.hat); }
  else if (off(brim && o.glasses === 'wrap')) { o.glasses = 'shades'; set('shades', { material: 'dark' }); }
  const inSleeves = !o.outer && !o.coat && !o.mid; // nothing with sleeves over the shirt or T-shirt
  if (off(o.scarf === 'scarf' && inSleeves)) set(o.shirt ?? 'tee', { sleeves: 'long' });
  const isAccent = (id?: string) => !!id && accents.some(a => a.id === id);
  if (o.shoe === 'runner' && off(o.looks.runner.color === tone('runner', 'Acid green') && (fabric === 'wool' || isAccent(o.bag)))) calm('runner');
  if (short && !o.sockless && echo && isAccent(o.shoe)) set('sock', { color: tone('sock', 'Cream') }); // the same color on sock and shoe looks like a boot
  // The pants come up to meet a crop, so it only rarely shows skin
  const OVERLAP = 0.4, highRise = CROP_HEM_Y + OVERLAP - RISE_BASE_Y, cropped = [o.tee, o.shirt, o.mid].some(id => !!id && o.looks[id]?.top === 'cropped');
  if (off(cropped && PRESETS[cut].rise < highRise)) o.rise = highRise;
  const shown = accents.filter(({ id, option }) => o.looks[id].color === option.color && [...Object.values(o)].includes(id));
  const named = shown.map(({ id, option }) => { const tab = (Object.keys(STYLES) as PieceId[]).find(t => id in STYLES[t])!, what = STYLES[tab][id].toLowerCase(); return `${option.name.toLowerCase()} ${tab !== 'pants' ? what : short ? what.replace(' shorts', '') + ' shorts' : what + ' pants'}`; });
  o.scheme = !named.length ? (mood === 'warm' ? 'All neutrals, on the warm side' : 'All neutrals, on the cool side') : named.length === 1 ? `Neutrals and one pop: ${named[0]}` : `Neutrals, with ${named.join(' and ')}: ${rule === 'near' ? 'neighbors' : 'opposites'} on the color wheel`;
  return o;
};

/** Several outfits for one day, each as unlike the ones before it as a few tries can find. */
export const several = (count: number, day: Day): Outfit[] => {
  const TRIES = 14, all: Outfit[] = [], partsOf = (o: Outfit) => [o.outer ?? o.coat, o.coat, o.mid, o.shirt && 'shirt-' + o.looks.oxford.material, o.tee, o.hat, o.fabric, o.shoe, o.outer && o.looks[o.outer]?.color].filter(k => k && k !== 'none');
  while (all.length < count) {
    const shared = (o: Outfit) => { const mine = partsOf(o); return all.reduce((sum, other) => sum + partsOf(other).filter(k => mine.includes(k)).length, 0); };
    all.push(Array.from({ length: TRIES }, () => invent(day)).map(o => ({ o, score: shared(o) })).sort((a, b) => a.score - b.score)[0].o);
  }
  return all;
};
