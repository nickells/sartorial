// Keeps the panel up to date and handles its clicks.
import { BODY_THIGH_FLAT, BOMBER_HEM_Y, CARDIGAN_HEM_Y, CHORE_HEM_Y, CROP_HEM_Y, FISHERMAN_HEM_Y, FISHING_HEM_Y, HEIGHT, KNEE_Y, LONG_HEM_Y, RAIN_HEM_Y, REGULAR_HEM_Y, SUIT_VEST_HEM_Y, TRUCKER_HEM_Y, VEST_HEM_Y } from '../shared/body.ts';
import { type FabricId, type Look, type Measure, type PieceId, type ShoeId, type TabId, type VestId } from '../wardrobe/types.ts';
import { FELT_HATS, PRESETS, SLIDERS, STYLES } from '../wardrobe/items.ts';
import { collarOf, colorOf, fitOf, inPullover, isShut, longBefore, materialOf, printOf, S, setLongBefore, shirtsSeen, sleevesOf, tooChunky, topOf, turtleneckEnd, wrapOf } from '../wardrobe/state.ts';
import { fit, SHORTS_INSEAM, shortsName } from '../wardrobe/fit.ts';
import { $, beltOn, isGym, legsOf, onAge, onLook, onWear, pieceIn, tabBody, TABS, wearPiece, wornIn } from './controls.ts';
import { earlier, invent, OUTFITS, putOn, tone } from '../wardrobe/outfits.ts';

$('outfits').innerHTML = `${Object.keys(OUTFITS).map(n => `<button id="outfit-${n}" data-outfit="${n}">${n} guy</button>`).join('')}<button id="surprise" data-surprise>Surprise me</button><button id="undo" data-undo>Go back</button>`;

const breakName = (excess: number, hemY: number, hem: number) =>
  hemY > 5.5 ? 'Cropped, ankle shows' : excess <= 0.1 ? 'No break, sits clean' : excess < 1.6 ? 'Slight break' : excess < 3 ? 'Full break' : hem > 9 ? 'Puddles on the shoe' : 'Stacks at the ankle';

const wearName = (w: number) => w < 0.06 ? 'New' : w < 0.35 ? 'Broken in' : w < 0.72 ? 'Nicely faded' : 'Beat up';

const press = (sel: string, on: (d: DOMStringMap) => boolean) => document.querySelectorAll<HTMLElement>(sel).forEach(b => b.setAttribute('aria-pressed', String(on(b.dataset))));
let shownBody = '';
export const paint = () => {
  press('[data-outfit]', d => d.outfit === S.outfit); $<HTMLButtonElement>('undo').disabled = !earlier.length;
  const id = pieceIn(S.tab), off = wornIn(S.tab) === 'none', bodyKey = S.tab + id + S.front + off + S.belt + !!S.cut.short + S.sockless;
  if (bodyKey !== shownBody) {
    // The options only change shape with the tab or style. Put keyboard focus back on the button that was just pressed.
    const focused = document.activeElement?.id; shownBody = bodyKey;
    $('options').innerHTML = tabBody(); $('options').setAttribute('aria-labelledby', 'tab-' + S.tab);
    if (focused) document.getElementById(focused)?.focus();
  }
  document.querySelectorAll<HTMLElement>('[data-tab]').forEach(b => {
    const tab = b.dataset.tab as TabId, on = tab === S.tab, worn = wornIn(tab);
    b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    const flip = document.getElementById('on-' + tab); if (flip) flip.setAttribute('aria-checked', String(worn !== 'none'));
    b.classList.toggle('unworn', worn === 'none');
  });
  document.getElementById('on-belt')?.setAttribute('aria-checked', String(S.belt !== 'none'));
  document.getElementById('on-sock')?.setAttribute('aria-checked', String(!S.sockless));
  if (document.getElementById('s-shorts')) { const long = S.cut.shorts ?? SHORTS_INSEAM; $<HTMLInputElement>('s-shorts').value = String(long); $('o-shorts').textContent = long.toFixed(1) + ' in'; }
  if (S.tab === 'pants') for (const s of SLIDERS) if (document.getElementById('s-' + s.key)) {
    $<HTMLInputElement>('s-' + s.key).value = String(S.cut[s.key]);
    $('o-' + s.key).textContent = S.cut[s.key].toFixed(1) + ' in';
  }
  // Nothing is marked as chosen while the piece is off
  const now: Record<string, string> = off ? {} : { ...S.tab === 'pants' ? { pants: S.fabric, hem: S.cut.cinched ? 'cinched' : S.cut.cuffed ? 'cuffed' : 'plain', length: S.cut.short ? 'shorts' : 'full', belt: S.belt, beltcolor: colorOf(pieceIn('belt')) } : { [S.tab]: id }, sockcolor: colorOf('sock'), front: S.front, jacketfront: isShut(id) ? 'closed' : 'open', top: topOf(id), print: printOf(id), color: colorOf(id), fit: fitOf(id), material: materialOf(id), collar: collarOf(), sleeves: sleevesOf(id), wrap: wrapOf() };
  $<HTMLInputElement>('any-color').value = colorOf(id); const anyBelt = document.getElementById('any-beltcolor') as HTMLInputElement | null; if (anyBelt) anyBelt.value = colorOf(S.belt); const anySock = document.getElementById('any-sockcolor') as HTMLInputElement | null; if (anySock) anySock.value = colorOf('sock');
  $<HTMLInputElement>('s-wear').value = String(S.wear); $('o-wear').textContent = wearName(S.wear);
  press('[data-cut]', d => d.cut === S.preset); press('[data-set]', d => now[d.set!] === d.to);
  press('#dark', () => S.dark); press('#live', () => S.live); press('#close', () => S.close); press('#pin', () => !!S.pinned);
  const pin = document.getElementById('pin'); if (pin) pin.textContent = S.pinned ? 'Unpin' : 'Pin to compare';
  const f = fit(S.cut, S.shoe);
  const vestClosed = isShut(S.vest);
  const JACKET_ENDS: Record<string, number> = { trucker: TRUCKER_HEM_Y, bomber: BOMBER_HEM_Y, leather: BOMBER_HEM_Y, shearling: BOMBER_HEM_Y, shell: BOMBER_HEM_Y, fleece: BOMBER_HEM_Y, puffer: BOMBER_HEM_Y, rain: RAIN_HEM_Y }, jacketEnd = isShut(S.outer) ? JACKET_ENDS[S.outer] ?? CHORE_HEM_Y : f.waistY;
  // Anything closed at the front covers the waist. An open jacket or coat still shows it between the edges.
  const seen = shirtsSeen(), endOf = (id: string) => ({ tucked: f.waistY, cropped: CROP_HEM_Y, regular: REGULAR_HEM_Y, long: LONG_HEM_Y })[topOf(id)];
  const shirtEnd = Math.min(seen.oxford && !seen.open ? endOf('oxford') : f.waistY, seen.tee ? endOf(S.tee) : f.waistY);
  const knitEnd = S.mid === 'cardigan' ? S.knitOpen ? f.waistY : CARDIGAN_HEM_Y : inPullover() ? FISHERMAN_HEM_Y : seen.turtle ? turtleneckEnd(endOf('turtleneck')) : f.waistY;
  const legTop = Math.min(f.waistY, shirtEnd, knitEnd, vestClosed ? { quilted: VEST_HEM_Y, suit: SUIT_VEST_HEM_Y, fishing: FISHING_HEM_Y, none: f.waistY }[S.vest] : f.waistY, jacketEnd);
  const room = (S.cut.thigh - BODY_THIGH_FLAT) * 2; // flat width counts once for the front and once for the back
  const rows = [['Legs look like', `${Math.round((legTop / HEIGHT) * 100)}% of total height`]];
  if (S.tab === 'pants') rows.push(['Room at thigh', room < 0.3 ? 'None, skin tight' : `${room.toFixed(1)} in around the leg`]);
  if (S.tab === 'pants' || S.tab === 'shoe') rows.push([S.cut.short ? 'Shorts end' : 'At the shoe', S.cut.short ? shortsName(f.hemY - KNEE_Y) : f.tucked ? 'Tucked into the cuff' : f.cinched ? 'Cinched at the ankle' : breakName(f.excess, f.hemY, S.cut.hem)]);
  if (beltOn() && legTop < f.waistY) rows.push(['Belt', shirtEnd < f.waistY ? 'Hidden under the shirt' : knitEnd < f.waistY ? `Hidden under the ${S.mid === 'fisherman' || S.mid === 'crewneck' ? 'sweater' : S.mid}` : `Hidden under the ${vestClosed ? 'vest' : 'jacket'}`]);
  if (S.shirt !== 'none' && seen.turtle) rows.push(['Button-down', 'Hidden under the turtleneck']);
  if (S.scarf === 'tie' && seen.turtle) rows.push(['Necktie', 'Hidden under the turtleneck']);
  if (S.tee !== 'none' && !seen.tee) rows.push([STYLES.tee[S.tee], `Hidden under the ${seen.turtle ? 'turtleneck' : 'button-down'}`]);
  const overChain = S.mid === 'hoodie' ? 'hoodie' : seen.oxford && !seen.open && !seen.undone && S.scarf === 'tie' ? 'button-down' : '';
  if (S.chain !== 'none' && overChain) rows.push(['Chain', `Hidden under the ${overChain}`]);
  if (S.scheme) rows.unshift(['Colors', S.scheme]);
  $('read').innerHTML = rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
};

const setLook = (change: Look, piece: PieceId = S.tab) => { const id = pieceIn(piece); S.looks = { ...S.looks, [id]: { ...S.looks[id], ...change } }; };
const dyeSocks = (color: string) => { S.looks = { ...S.looks, sock: { color } }; };
$('panel').addEventListener('input', e => {
  const el = e.target as HTMLInputElement;
  if (el.type === 'color') return; // handled once a color is settled on, below
  if ('wear' in el.dataset) { S.wear = Number(el.value); paint(); onAge(); return; }
  if ('shorts' in el.dataset) { S.cut = { ...S.cut, shorts: Number(el.value) }; S.outfit = S.scheme = ''; paint(); onWear(); return; }
  S.cut = { ...S.cut, [el.dataset.key as Measure]: Number(el.value) };
  S.preset = S.outfit = S.scheme = '';
  paint(); onWear();
});
$('panel').addEventListener('change', e => { const el = e.target as HTMLInputElement; if (el.type === 'color') { S.outfit = S.scheme = ''; if (el.id === 'any-sockcolor') dyeSocks(el.value); else setLook({ color: el.value }, el.id === 'any-beltcolor' ? 'belt' : S.tab); wearPiece(S.tab, true); paint(); onWear(); } });
const openTab = (tab: TabId) => { S.tab = tab; paint(); onLook(); };
$('tabs').addEventListener('keydown', e => {
  const all = Object.keys(TABS) as TabId[], step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0; if (!step) return;
  openTab(all[(all.indexOf(S.tab) + step + all.length) % all.length]); $('tab-' + S.tab).focus(); e.preventDefault();
});
$('panel').addEventListener('click', e => {
  const d = (e.target as Element).closest('button')?.dataset;
  if (!d) return;
  if (d.tab) { openTab(d.tab as TabId); return; }
  if (d.outfit || 'surprise' in d || 'undo' in d) {
    if (d.outfit) { putOn(OUTFITS[d.outfit]); S.outfit = d.outfit; } else if ('surprise' in d) putOn(invent()); else Object.assign(S, earlier.pop(), { close: false });
    paint(); onWear(); onLook(); return;
  }
  S.outfit = S.scheme = ''; const hadTie = S.scarf === 'tie', hadSuitVest = S.vest === 'suit'; // changed by hand from here on
  if ('pin' in d) S.pinned = S.pinned ? null : { ...S.cut };
  if (d.cut) { S.cut = { ...PRESETS[d.cut], ...legsOf(S.cut) }; S.preset = d.cut; }
  if ('sock' in d) S.sockless = !S.sockless;
  if (d.on) { wearPiece(d.on as PieceId, wornIn(d.on as PieceId) === 'none'); }
  if (d.set) {
    const to = d.to!;
    if (d.set === 'color' || d.set === 'fit' || d.set === 'material' || d.set === 'top' || d.set === 'print' || d.set === 'collar' || d.set === 'sleeves' || d.set === 'wrap') { const hat = pieceIn(S.tab); if (d.set === 'material' && pieceIn(S.tab) === 'trucker' && to !== materialOf('trucker')) setLook({ color: tone('trucker', to === 'suede' ? 'Tan' : 'Indigo') }); if (d.set === 'material' && hat === 'parka' && to !== materialOf(hat)) setLook({ color: tone(hat, to === 'corduroy' ? 'Tan' : 'Sage') }); if (d.set === 'material' && FELT_HATS[hat] && to !== materialOf(hat)) setLook({ color: tone(hat, to === 'straw' ? 'Natural straw' : FELT_HATS[hat]!) }); setLook({ [d.set]: to }); if (d.set === 'wrap' && (to === 'draped' || to === 'tucked')) S.jacketShut = to === 'tucked'; /* one hangs down inside an open jacket, and the other needs a closed one to hold it */ } // suede starts out tan, and denim blue. A corduroy parka starts out tan, and a nylon one sage. Straw starts out straw-colored
    else if (d.set === 'jacketfront') { if (S.tab === 'mid') S.knitOpen = to === 'open'; else if (S.tab === 'vest') S.vestShut = to === 'closed'; else S.jacketShut = to === 'closed'; }
    else if (d.set === 'vest') { if (to === 'suit' && S.vest !== 'suit') S.vestShut = true; S.vest = to as VestId; } // a suit vest is nearly always worn buttoned
    else if (d.set === 'sockcolor') dyeSocks(to);
    else if (d.set === 'shoe') { if (to !== S.shoe) S.sockless = to === 'loafer'; S.shoe = to as ShoeId; }
    else if (d.set === 'beltcolor') setLook({ color: to }, 'belt');
    else if (d.set === 'hem') S.cut = { ...S.cut, cuffed: to === 'cuffed', cinched: to === 'cinched' };
    else if (d.set === 'length') S.cut = { ...S.cut, short: to === 'shorts' };
    else if (d.set === 'pants') {
      const was = isGym(); S.fabric = to as FabricId; if (to !== 'cargo') S.cut = { ...S.cut, cinched: false };
      if (isGym() && !was) { setLongBefore(!S.cut.short); S.cut = { ...S.cut, short: true, cuffed: false }; } else if (was && !isGym() && longBefore) S.cut = { ...S.cut, short: false };
    }
    else Object.assign(S, { [d.set]: to });
    wearPiece(S.tab, true);
    if (((d.set === 'front' && to !== 'buttoned') || (d.set === 'collar' && to === 'camp')) && S.scarf === 'tie') S.scarf = 'none'; // nobody undoes a button under a tie
    if (d.set === 'front' && (to === 'open' || to === 'ralph')) wearPiece('tee', true); // something to show underneath
  }
  if (S.vest === 'suit' && tooChunky(S.mid)) wearPiece(hadSuitVest ? 'vest' : 'mid', false); // the one just picked stays on
  if (S.scarf === 'tie' && !hadTie) { wearPiece('shirt', true); S.front = 'buttoned'; } // a tie needs a collar
  paint(); onWear();
});

$('bar').addEventListener('click', e => {
  const d = (e.target as Element).closest('button')?.dataset;
  if (!d) return;
  if ('dark' in d) { S.dark = !S.dark; onLook(); paint(); }
  if ('live' in d) { S.live = !S.live; onLook(); paint(); }
  if ('close' in d) { S.close = !S.close; onLook(); paint(); }
});
