// The weather page: five outfits for the next few hours, each on a small fitting room in a frame.
import { several, stateOf } from '../wardrobe/outfits.ts';
import { dayFrom, type Hours } from '../wardrobe/weather.ts';
import { DRESSED, type Dragged, handOver } from '../shared/handoff.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
interface Place { name: string; latitude: number; longitude: number; timezone?: string }
const PLACE_KEY = 'place', POSES = ['pockets', 'crossed', 'hips', 'cuff', ''], HOURS = 8;
const temp = $('temp'), city = $<HTMLInputElement>('city'), men = $('men');
const fahrenheit = /-US\b/.test(navigator.language), degrees = (f: number) => `${Math.round(fahrenheit ? f : (f - 32) / 1.8)}°`;

const getJson = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} from ${new URL(url).host}`); return r.json(); };
const find = async (name: string, timezone?: string): Promise<Place | undefined> => {
  const all: Place[] = (await getJson(`https://geocoding-api.open-meteo.com/v1/search?count=10&name=${encodeURIComponent(name)}`)).results ?? [];
  return all.find(p => p.timezone === timezone) ?? all[0];
};
/** Each frame starts only once it is about to be seen, so a phone doesn't run all five at once. */
const starter = new IntersectionObserver(seen => { for (const { target, isIntersecting } of seen) if (isIntersecting) { const f = target as HTMLIFrameElement; f.src = f.dataset.src!; starter.unobserve(f); } }, { root: men, rootMargin: '0px 60%' });
/** While busy, a hanger swings in place of the men. */
const busy = (on: boolean) => men.setAttribute('aria-busy', String(on));
/** Nobody is shown until everyone on screen is dressed. Those further along a phone's row can finish later. */
const reveal = () => { const { left, right } = men.getBoundingClientRect(); if ([...men.children].every(a => { const at = a.getBoundingClientRect(); return a.classList.contains('dressed') || at.right <= left || at.left >= right; })) busy(false); };
addEventListener('message', e => { if (e.origin !== location.origin || e.data !== DRESSED) return; [...men.querySelectorAll('iframe')].find(f => f.contentWindow === e.source)?.parentElement!.classList.add('dressed'); reveal(); });
const LONGEST_WAIT_MS = 20000; // then show whatever there is, in case one never finishes
let asked = 0; // so a slow answer for one place can't replace a newer one
const show = async (place: Place) => {
  const turn = ++asked, NEARBY = 1; // decimals of a degree: about 10 km, which is close enough for weather
  city.value = place.name; temp.textContent = ''; men.replaceChildren(); busy(true);
  const { current, hourly } = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude.toFixed(NEARBY)}&longitude=${place.longitude.toFixed(NEARBY)}&current=temperature_2m&hourly=apparent_temperature,precipitation_probability,precipitation,snowfall,cloud_cover,is_day&temperature_unit=fahrenheit&forecast_hours=${HOURS}&timezone=auto`);
  if (turn !== asked) return;
  temp.textContent = degrees(current.temperature_2m);
  men.replaceChildren(...several(POSES.length, dayFrom(hourly as Hours, new Date(), place.latitude)).map((o, i) => {
    const query = handOver(String(i), { wear: stateOf(o), pose: POSES[i] }), link = document.createElement('a'), frame = document.createElement('iframe'), grip = document.createElement('span');
    link.href = `./${query}`; link.setAttribute('aria-label', `Outfit ${i + 1}`); frame.dataset.src = `mini.html${query}`; frame.tabIndex = -1; frame.title = `Outfit ${i + 1}`; frame.inert = true;
    link.draggable = false; link.append(frame, grip); starter.observe(frame); return link;
  }));
  setTimeout(() => { if (turn === asked) { busy(false); for (const a of men.children) a.classList.add('dressed'); } }, LONGEST_WAIT_MS);
};
// Dragging a man turns him, and a tap opens his outfit in the full fitting room.
const TAP_WOBBLE = 6, KEY_DRAG = 27; // in pixels: how far a tap may slip, and how far one arrow key press counts as dragging
let drag: { frame: HTMLIFrameElement; id: number; from: number; x: number } | null = null, turned = false;
const turnBy = (frame: HTMLIFrameElement, dragged: number) => frame.contentWindow?.postMessage({ dragged } satisfies Dragged, location.origin);
const manAt = (e: Event) => (e.target as Element).closest('a')?.querySelector('iframe');
men.addEventListener('pointerdown', e => {
  turned = false; const frame = manAt(e); if (!frame || e.button || drag || !(e.target as Element).matches('span')) return;
  drag = { frame, id: e.pointerId, from: e.clientX, x: e.clientX };
});
men.addEventListener('pointermove', e => {
  if (e.pointerId !== drag?.id) return;
  if (!turned && Math.abs(e.clientX - drag.from) > TAP_WOBBLE) { turned = true; (e.target as Element).setPointerCapture(e.pointerId); }
  if (turned) { turnBy(drag.frame, e.clientX - drag.x); drag.x = e.clientX; }
});
for (const t of ['pointerup', 'pointercancel'] as const) addEventListener(t, e => { if (e.pointerId === drag?.id) drag = null; });
men.addEventListener('click', e => { if (turned) e.preventDefault(); turned = false; });
men.addEventListener('keydown', e => { const way = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0, frame = manAt(e); if (way && frame) { turnBy(frame, way * KEY_DRAG); e.preventDefault(); } });

const keep = (place: Place) => { localStorage.setItem(PLACE_KEY, JSON.stringify(place)); return show(place); };
const trying = (work: Promise<unknown>) => work.catch(e => { console.error(e); temp.textContent = '–'; busy(false); });

$('where').addEventListener('submit', e => {
  e.preventDefault(); city.blur(); if (!city.value.trim()) return;
  trying(find(city.value.trim()).then(p => { if (p) return keep(p); city.setCustomValidity('Not found'); city.reportValidity(); }));
});
city.addEventListener('input', () => city.setCustomValidity(''));
city.addEventListener('focus', () => city.select());
$('here').addEventListener('click', () => navigator.geolocation.getCurrentPosition(({ coords }) => { trying(keep({ name: 'Here', latitude: coords.latitude, longitude: coords.longitude })); }, e => console.error(e)));

/** Until he is told where, the city his time zone is named after is a fair guess. */
const guess = () => { const { timeZone } = Intl.DateTimeFormat().resolvedOptions(); return find(timeZone.split('/').pop()!.replaceAll('_', ' '), timeZone); };
const saved = localStorage.getItem(PLACE_KEY);
trying(saved ? show(JSON.parse(saved)) : guess().then(p => { if (p) return show(p); busy(false); city.focus(); }));
