// The weather he dresses for, and how the time of year leans his colors.

import { type Sky } from '../shared/handoff.ts';

/** Feels-like temperatures in °F. Each names the coolest that still counts. */
export const HOT = 75, SHORTS_FROM = 68, WARM = 60, COLD = 45, FREEZING = 32;
export type Season = 'spring' | 'fall';
export interface Day { /** The coldest it will feel, in °F. */ low: number; /** Rain, or snow, at some point. */ wet: boolean; snow: boolean; /** Whether it is coming down already. */ falling: boolean; sunny: boolean; /** Only in spring and fall. Strength runs from 0 to 1, at the season's height. */ lean?: { season: Season; strength: number } }
/** One hour of a forecast, in °F. */
export interface Hour { temp: number; feels: number; sky: Sky; sunUp: boolean }

/** Colors that feel like the season, by the names they have in the wardrobe. */
export const SEASON_COLORS: Record<Season, string[]> = {
  spring: ['Pink', 'White', 'Cream', 'Stone', 'Bone', 'Ecru', 'Sand', 'Natural', 'Blue', 'Light blue', 'Light wash', 'Green', 'Sage', 'Yellow', 'Washed purple'],
  fall: ['Rust', 'Mustard', 'Burgundy', 'Oxblood', 'Brick', 'Orange', 'Camel', 'Tan', 'Brown', 'Dark brown', 'Chocolate', 'Brown duck', 'Moss', 'Olive', 'Dark olive', 'Army olive', 'Forest', 'Dark green'],
};
/** How far a date is into spring or fall. It builds up to the middle of the season and fades out again, half a year apart either side of the equator. */
export const seasonAt = (date: Date, latitude: number): Day['lean'] => {
  const TROPICS = 23.4, DAY_MS = 86_400_000, YEAR = 365.25, SPRING_PEAK = 110 /* 20 April */, FALL_PEAK = 293 /* 20 October */, REACH = 55; // days, from the peak until it has faded out
  if (Math.abs(latitude) < TROPICS) return undefined;
  const day = (date.getTime() - new Date(date.getFullYear(), 0, 1).getTime()) / DAY_MS + 1, away = (peak: number) => { const d = Math.abs(day - peak); return Math.min(d, YEAR - d); };
  const near = (peak: number) => Math.max(0, 1 - away(peak) / REACH), [early, late] = [near(SPRING_PEAK), near(FALL_PEAK)], strength = Math.max(early, late);
  return strength ? { season: early > late === latitude > 0 ? 'spring' : 'fall', strength } : undefined;
};

const RAINY: Sky[] = ['drizzle', 'rain', 'storm'];
export const isFalling = (sky: Sky) => sky === 'snow' || RAINY.includes(sky);
/** The weather to dress for, from now on. The first of the hours is now. */
export const dayFrom = (hours: Hour[], date: Date, latitude: number): Day => {
  const SUNNY_HOURS = 2, count = (is: (h: Hour) => boolean) => hours.filter(is).length, rainy = count(h => RAINY.includes(h.sky)), snowy = count(h => h.sky === 'snow'), snow = snowy > 0 && snowy >= rainy;
  return { low: Math.min(...hours.map(h => h.feels)), snow, wet: rainy > 0 && !snow, falling: isFalling(hours[0].sky), sunny: count(h => h.sunUp && (h.sky === 'clear' || h.sky === 'partly')) >= SUNNY_HOURS, lean: seasonAt(date, latitude) };
};
/** Which hours his clothes are for, beyond how it is now: any with rain or snow, and the coldest if it calls for warmer clothes. */
export const dressedFor = (hours: Hour[]) => {
  const warmth = ({ feels }: Hour) => [HOT, SHORTS_FROM, WARM, COLD, FREEZING].filter(from => feels >= from).length, coldest = hours.reduce((a, b) => (b.feels < a.feels ? b : a));
  return hours.filter(h => isFalling(h.sky) || (h === coldest && warmth(h) < warmth(hours[0])));
};
