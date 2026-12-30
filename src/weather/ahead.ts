// A small strip with the weather over the hours ahead. The hours he is dressed for stand out.
import { type Hour } from '../wardrobe/weather.ts';
import { type Sky } from '../shared/handoff.ts';

/** Line drawings on a 24 by 24 grid, like the location button's. */
const CLOUD = 'M7 15.5a4 4 0 0 1 .3-8 5.2 5.2 0 0 1 10-.2 4.1 4.1 0 0 1-.3 8.2Z', SUN = 'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.3 1.3M17.7 17.7 19 19M5 19l1.3-1.3M17.7 6.3 19 5', MOON = 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z';
const DRAWN: Record<Exclude<Sky, 'clear'>, [name: string, lines: string]> = {
  partly: ['Partly cloudy', 'M8 18.5a3.5 3.5 0 0 1 .2-7 4.6 4.6 0 0 1 8.9-.1 3.6 3.6 0 0 1-.2 7.1ZM5.5 9.5a4 4 0 0 1 6.5-3.7M8.5 1.5v1.3M2 8h1.3M3.7 3.3l1 1'], cloudy: ['Cloudy', 'M7 18a4 4 0 0 1 .3-8 5.2 5.2 0 0 1 10-.2A4.1 4.1 0 0 1 17 18Z'], fog: ['Fog', 'M4 8h16M4 12h16M4 16h16'],
  drizzle: ['Drizzle', `${CLOUD}M9 19v.5M15 19v.5`], rain: ['Rain', `${CLOUD}M8.5 18.5l-1 3M12.5 18.5l-1 3M16.5 18.5l-1 3`], snow: ['Snow', `${CLOUD}M8 19v.1M12 21.5v.1M16 19v.1`], storm: ['Thunderstorm', `${CLOUD}M12.5 15.5l-2.5 3.5h3.5l-2 3.5`],
};
export const makeAhead = (list: HTMLElement, degrees: (f: number) => string) => (hours: (Hour & { at: Date })[], marked: Hour[], timeZone?: string) => {
  list.replaceChildren(...hours.map(h => {
    const [name, lines] = h.sky === 'clear' ? h.sunUp ? ['Sunny', SUN] : ['Clear', MOON] : DRAWN[h.sky], item = document.createElement('li'); item.classList.toggle('marked', marked.includes(h));
    item.innerHTML = `<span>${h.at.toLocaleTimeString([], { hour: 'numeric', timeZone })}</span><svg viewBox="0 0 24 24" role="img" aria-label="${name}"><path d="${lines}"/></svg><span>${degrees(h.temp)}</span>`; return item;
  }));
};
