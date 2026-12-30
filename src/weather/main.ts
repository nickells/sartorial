// The weather page: five outfits for the hours ahead, each on a man in one 3D scene.
import { several, stateOf } from '../wardrobe/outfits.ts';
import { dayFrom, dressedFor, type Hour, isFalling } from '../wardrobe/weather.ts';
import { type Handoff, handOver, type Light, NEARLY, type Sky } from '../shared/handoff.ts';
import { clamp, smooth } from '../shared/math.ts';
import { makeGlobe } from './globe.ts';
import { makeRow } from './row.ts';
import { makeAhead } from './ahead.ts';
import { makeSky } from './sky.ts';
import { RISES_AT, sunAt } from './sun.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
interface Place { name: string; latitude: number; longitude: number; timezone?: string }
/** One press away, picked for how different their weather is. */
const SHORTCUTS: (Place & { short?: string })[] = [
  { name: 'Honolulu', latitude: 21.3, longitude: -157.9 }, { name: 'Los Angeles', short: 'LA', latitude: 34.1, longitude: -118.2 }, { name: 'New York', short: 'NYC', latitude: 40.7, longitude: -74 }, { name: 'Stockholm', latitude: 59.3, longitude: 18.1 },
  { name: 'Dubai', latitude: 25.2, longitude: 55.3 }, { name: 'Singapore', latitude: 1.3, longitude: 103.8 }, { name: 'Tokyo', latitude: 35.7, longitude: 139.7 }, { name: 'Sydney', latitude: -33.9, longitude: 151.2 },
];
const PLACE_KEY = 'place', POSES = ['pockets', 'crossed', 'hips', 'cuff', ''], AHEAD = 12, EVERY = 2 /* hours he is dressed for, and between those shown */, ARC = 1.15; // the last is how far the row curves round, in radians from the first man to the last
const temp = $('temp'), sky = $('sky'), time = $('time'), city = $<HTMLInputElement>('city'), men = $('men'), shortcuts = $('shortcuts');
const saved = localStorage.getItem(PLACE_KEY), elsewhere = SHORTCUTS.filter(({ name }) => !saved?.includes(name)), globe = makeGlobe($<HTMLCanvasElement>('globe'), elsewhere[Math.floor(Math.random() * elsewhere.length)]); // the first flight comes in from another of the cities
const fahrenheit = /-US\b/.test(navigator.language), degrees = (f: number) => `${Math.round(fahrenheit ? f : (f - 32) / 1.8)}°`;

/** The sky now, from the numbers forecasters use for it: each name covers every number up to its own. */
const SKIES: [upTo: number, name: string, sky: Sky][] = [[1, 'Clear', 'clear'], [2, 'Partly cloudy', 'partly'], [3, 'Cloudy', 'cloudy'], [48, 'Fog', 'fog'], [57, 'Drizzle', 'drizzle'], [67, 'Rain', 'rain'], [77, 'Snow', 'snow'], [82, 'Rain', 'rain'], [86, 'Snow', 'snow'], [99, 'Thunderstorm', 'storm']];
const skyOf = (code: number, day: boolean) => { const [, name, sky] = SKIES.find(([upTo]) => code <= upTo) ?? SKIES[0]; return { name: sky === 'clear' && day ? 'Sunny' : name, sky }; };
const showAhead = makeAhead($('ahead'), degrees), air = makeSky($<HTMLCanvasElement>('air'), $('ground'));
/** Lights the page and the air for the sky and the sun. The men are lit the same way, in their own scene. */
const lightUp = (light: Light) => {
  const { height } = light.sun, open = light.sky === 'clear' || light.sky === 'partly', dark = 1 - smooth(-9, 6, height), dusk = open ? clamp(1 - Math.abs(height) / 11) : 0, WHITE_INK_FROM = 0.3; // the numbers are degrees of the sun's height
  const { style, dataset } = document.documentElement; style.setProperty('--dark', dark.toFixed(3)); style.setProperty('--dusk', dusk.toFixed(3)); Object.assign(dataset, { sky: light.sky, time: dark > WHITE_INK_FROM ? 'night' : 'day' }); air.show(light); globe.repaint();
};
let brewing = 0;
/** Lightning every so often, on everyone at once. */
const brew = () => { const SOONEST_MS = 3500, SPREAD_MS = 7000; brewing = window.setTimeout(() => { air.strike(); row?.strike(); brew(); }, SOONEST_MS + Math.random() * SPREAD_MS); };

/** The place on show, with its sky and its clock. The sun moves on with the time. */
let there: { place: Place; sky: Sky; zone?: string } | undefined, lit = 0;
const lightNow = (): Light => ({ sky: there!.sky, sun: sunAt(new Date(), there!.place.latitude, there!.place.longitude) });
const TICK_MS = 1000, SUN_MOVES_MS = 60_000;
const tick = () => {
  if (!there) return; time.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', timeZone: there.zone });
  if (performance.now() - lit > SUN_MOVES_MS) { lit = performance.now(); const light = lightNow(); lightUp(light); row?.light(light); }
};
setInterval(tick, TICK_MS);

const getJson = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} from ${new URL(url).host}`); return r.json(); };
const find = async (name: string, timezone?: string): Promise<Place | undefined> => {
  const all: Place[] = (await getJson(`https://geocoding-api.open-meteo.com/v1/search?count=10&name=${encodeURIComponent(name)}`)).results ?? [];
  return all.find(p => p.timezone === timezone) ?? all[0];
};
/** The name of the town at a spot. Rounded, so the lookup never gets an exact address. */
const townAt = async ({ latitude, longitude }: GeolocationCoordinates) => {
  const NEARBY = 2; // decimals of a degree: about 1 km
  const { city, locality } = await getJson(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude.toFixed(NEARBY)}&longitude=${longitude.toFixed(NEARBY)}&localityLanguage=en`);
  return String(city || locality).replace(/^(City|Town|Village) of /, '');
};
/** A link for each man. It opens his outfit in the full fitting room, and he stands wherever it is. The names of his clothes go in the space around it. */
const links = POSES.map((_, i) => { const link = document.createElement('a'); link.setAttribute('aria-label', `Outfit ${i + 1}`); link.draggable = false; link.append(document.createElement('div'), document.createElement('span')); return link; }); men.append(...links);
let row: Awaited<ReturnType<typeof makeRow>> | undefined; const rowReady = makeRow($<HTMLCanvasElement>('view'), links, () => men.ariaBusy === 'true', (i, done, turn) => hear(i, done, turn)).then(made => row = made); rowReady.catch(() => {}); // show() is told if it fails
/** Men get dressed one at a time, so the page never has more than one of them to work on. */
let dressing: HTMLAnchorElement | null = null, queue: HTMLAnchorElement[] = [], outfits: Handoff[] = [];
const dressNext = () => { dressing = queue.shift() ?? null; if (dressing) { const i = links.indexOf(dressing); row!.wear(i, outfits[i]); } };
/** Each joins the queue only once he is about to be seen, so a phone doesn't dress all five at once. */
const starter = new IntersectionObserver(seen => { for (const { target, isIntersecting } of seen) if (isIntersecting) { queue.push(target as HTMLAnchorElement); starter.unobserve(target); } if (!dressing) dressNext(); }, { root: men, rootMargin: '0px 60%' });
/** While busy, the globe comes to the middle in place of the men, with a ring round it that fills as the work gets done. */
const busy = (on: boolean) => { men.setAttribute('aria-busy', String(on)); if (!on) globe.progress(1); row?.rest(on); };
const onScreen = () => { const { left, right } = men.getBoundingClientRect(); return links.filter(a => { const at = a.getBoundingClientRect(); return at.right > left && at.left < right; }); };
/** How far along each man is, from 0 to 1. */
const along = new WeakMap<Element, number>();
const PLACE_SHARE = 0.04, FORECAST_SHARE = 0.08; // how full the ring is once the place is known, and once its forecast is in
const showProgress = () => { if (men.ariaBusy !== 'true') return; const waiting = onScreen(); globe.progress(FORECAST_SHARE + (1 - FORECAST_SHARE) * waiting.reduce((sum, a) => sum + (along.get(a) ?? 0), 0) / waiting.length); };
/** Nobody is shown until everyone on screen is dressed. Those further along a phone's row can finish later. */
const reveal = () => { if (onScreen().every(a => a.classList.contains('dressed'))) busy(false); };
const hear = (i: number, done: number, turn?: number) => {
  if (turn !== asked) return; const link = links[i];
  along.set(link, Math.max(done, along.get(link) ?? 0)); showProgress(); if (done >= NEARLY && link === dressing) dressNext(); if (done < 1) return;
  link.classList.add('dressed'); if (men.ariaBusy === 'true') reveal(); else row!.rest(false);
};
const LONGEST_WAIT_MS = 20000; // then show whoever is ready, in case one never finishes
let asked = 0; // so a slow answer for one place can't replace a newer one
/** Hands everyone his outfit, to put on out of sight. */
const bringIn = (all: Handoff[]) => {
  starter.disconnect(); queue = []; dressing = null; row!.halt(); const turn = asked; outfits = all;
  links.forEach((link, i) => { link.href = `./${handOver(String(i), all[i])}`; starter.observe(link); });
  setTimeout(() => { if (turn === asked && men.ariaBusy === 'true') busy(false); }, LONGEST_WAIT_MS);
};
interface Forecast { current: { temperature_2m: number; apparent_temperature: number }; hourly: { time: string[]; temperature_2m: number[]; apparent_temperature: number[]; weather_code: number[]; precipitation_probability: (number | null)[] }; utc_offset_seconds: number }
/** Now, and then every other hour. An hour also stands for the one before it, so no rain is left out. */
const hoursFrom = ({ current, hourly, utc_offset_seconds }: Forecast, now: Sky, { latitude, longitude }: Place): (Hour & { at: Date })[] => {
  const LIKELY = 50 /* percent */, sunUp = (at: Date) => sunAt(at, latitude, longitude).height > RISES_AT, SECOND_MS = 1000;
  const skyAt = (i: number): Sky => { const { sky } = skyOf(hourly.weather_code[i], true); return isFalling(sky) && (hourly.precipitation_probability[i] ?? 100) < LIKELY ? 'cloudy' : sky; };
  const hours = [{ at: new Date(), temp: current.temperature_2m, feels: current.apparent_temperature, sky: now, sunUp: sunUp(new Date()) }];
  for (let i = EVERY; i <= AHEAD; i += EVERY) { const at = new Date(Date.parse(`${hourly.time[i]}Z`) - utc_offset_seconds * SECOND_MS), sky = skyAt(i), before = skyAt(i - 1); hours.push({ at, temp: hourly.temperature_2m[i], feels: hourly.apparent_temperature[i], sky: isFalling(sky) || !isFalling(before) ? sky : before, sunUp: sunUp(at) }); }
  return hours;
};
const show = async (place: Place) => {
  const turn = ++asked, NEARBY = 1; // decimals of a degree: about 10 km, which is close enough for weather
  SHORTCUTS.forEach(({ name }, i) => shortcuts.children[i].setAttribute('aria-pressed', String(name === place.name)));
  globe.turnTo(place); globe.progress(PLACE_SHARE); if (!temp.textContent) city.value = place.name; /* otherwise the last city stays up until there is weather to go with the new name */ nameClothes(-1); for (const a of links) { a.classList.remove('dressed'); along.delete(a); } men.scrollLeft = 0; busy(true);
  const { current, hourly, timezone, utc_offset_seconds } = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude.toFixed(NEARBY)}&longitude=${place.longitude.toFixed(NEARBY)}&current=temperature_2m,apparent_temperature,weather_code&hourly=temperature_2m,apparent_temperature,weather_code,precipitation_probability&forecast_hours=${AHEAD + 1}&temperature_unit=fahrenheit&timezone=auto`).catch(e => { if (turn === asked) { city.value = place.name; sky.textContent = time.textContent = ''; showAhead([], []); there = undefined; } throw e; });
  if (turn !== asked) return; globe.progress(FORECAST_SHARE);
  city.value = place.name; temp.textContent = degrees(current.temperature_2m); there = { place, sky: skyOf(current.weather_code, true).sky, zone: timezone }; const light = lightNow(), sunUp = light.sun.height > RISES_AT; lit = performance.now();
  sky.textContent = skyOf(current.weather_code, sunUp).name; tick(); lightUp(light); clearTimeout(brewing); if (light.sky === 'storm' && !air.calm.matches) brew();
  const hours = hoursFrom({ current, hourly, utc_offset_seconds }, light.sky, place), outfits = several(POSES.length, dayFrom(hours, new Date(), place.latitude)); showAhead(hours.slice(1), dressedFor(hours), timezone);
  men.classList.toggle('umbrella', outfits.some(o => o.bag === 'umbrella' && o.looks.umbrella.material === 'open')); // they are drawn a little smaller, to make space over them
  await rowReady; if (turn !== asked) return; row!.fall(light.sky); bringIn(outfits.map((o, i) => ({ wear: stateOf(o), pose: POSES[i], facing: -ARC * (i / (POSES.length - 1) - 0.5), light, turn })));
};
// Dragging a man turns him, and a tap opens his outfit in the full fitting room.
const TAP_WOBBLE = 6, KEY_DRAG = 27; // in pixels: how far a tap may slip, and how far one arrow key press counts as dragging
let drag: { i: number; id: number; from: number; x: number } | null = null, turned = false;
const manAt = (e: Event) => links.indexOf((e.target as Element).closest('a')!); // -1 beside them
men.addEventListener('pointerdown', e => {
  turned = false; const i = manAt(e); if (i < 0 || e.button || drag || !(e.target as Element).matches('span')) return;
  drag = { i, id: e.pointerId, from: e.clientX, x: e.clientX };
});
men.addEventListener('pointermove', e => {
  if (e.pointerId !== drag?.id) return;
  if (!turned && Math.abs(e.clientX - drag.from) > TAP_WOBBLE) { turned = true; (e.target as Element).setPointerCapture(e.pointerId); }
  if (turned) { row!.drag(drag.i, e.clientX - drag.x); drag.x = e.clientX; }
});
for (const t of ['pointerup', 'pointercancel'] as const) addEventListener(t, e => { if (e.pointerId === drag?.id) drag = null; });
men.addEventListener('click', e => { if (turned) e.preventDefault(); turned = false; });
men.addEventListener('keydown', e => { const way = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0, i = manAt(e); if (way && i >= 0) { row!.drag(i, way * KEY_DRAG); e.preventDefault(); } });

// Pointing at a man, holding a finger on him, or tabbing to him names his clothes.
let named = -1;
const nameClothes = (i: number) => {
  if (i === named) return; if (named >= 0) row?.label(named, null); named = i; if (i < 0) return;
  const { color: ink, backgroundColor: paper } = getComputedStyle(document.body), { left, right } = links[i].querySelector('div')!.getBoundingClientRect(); row?.label(i, { ink, paper, cut: [Math.max(0, -left), Math.max(0, right - innerWidth)] });
};
men.addEventListener('pointerover', e => nameClothes(manAt(e))); men.addEventListener('pointerleave', () => nameClothes(-1));
men.addEventListener('focusin', e => { if ((e.target as Element).matches(':focus-visible')) nameClothes(manAt(e)); }); men.addEventListener('focusout', () => nameClothes(-1));

const keep = (place: Place) => { localStorage.setItem(PLACE_KEY, JSON.stringify(place)); return show(place); };
const trying = (work: Promise<unknown>) => work.catch(e => { console.error(e); temp.textContent = '–'; busy(false); });

shortcuts.prepend(...SHORTCUTS.map(({ short, ...place }) => { const b = document.createElement('button'); b.textContent = short ?? place.name; b.addEventListener('click', () => { trying(keep(place)); }); return b; }));
$('where').addEventListener('submit', e => {
  e.preventDefault(); city.blur(); if (!city.value.trim()) return;
  trying(find(city.value.trim()).then(p => { if (p) return keep(p); city.setCustomValidity('Not found'); city.reportValidity(); }));
});
city.addEventListener('input', () => city.setCustomValidity(''));
city.addEventListener('focus', () => city.select());
$('here').addEventListener('click', () => navigator.geolocation.getCurrentPosition(({ coords }) => { trying(townAt(coords).catch(e => { console.error(e); return 'Here'; }).then(name => keep({ name, latitude: coords.latitude, longitude: coords.longitude }))); }, e => console.error(e)));

/** Until he is told where, the city his time zone is named after is a fair guess. */
const guess = () => { const { timeZone } = Intl.DateTimeFormat().resolvedOptions(); return find(timeZone.split('/').pop()!.replaceAll('_', ' '), timeZone); };
trying(saved ? show(JSON.parse(saved)) : guess().then(p => { if (p) return show(p); busy(false); city.focus(); }));
