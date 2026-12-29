// The weather he dresses for, and how the time of year leans his colors.

/** Feels-like temperatures in °F. Each names the coolest hour that still counts. */
export const HOT = 75, SHORTS_FROM = 68, WARM = 60, COLD = 45, FREEZING = 32;
export type Season = 'spring' | 'fall';
export interface Day { /** The coolest it will feel over the next hours, in °F. */ low: number; wet: boolean; snow: boolean; sunny: boolean; /** Only in spring and fall. Strength runs from 0 to 1, at the season's height. */ lean?: { season: Season; strength: number } }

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

export interface Hours { apparent_temperature: number[]; precipitation_probability: (number | null)[]; precipitation: number[]; snowfall: number[]; cloud_cover: number[]; is_day: number[] }
/** Sums up the next hours of a forecast. */
export const dayFrom = (h: Hours, date: Date, latitude: number): Day => {
  const LIKELY = 50 /* percent */, SOME_RAIN = 0.5 /* mm in all */, SOME_SNOW = 0.3 /* cm in all */, CLEAR = 45 /* percent cloud */, SUNNY_HOURS = 2;
  const sum = (all: number[]) => all.reduce((a, b) => a + b, 0), snow = sum(h.snowfall) >= SOME_SNOW;
  const falls = sum(h.precipitation) >= SOME_RAIN && Math.max(...h.precipitation_probability.map(p => p ?? 100)) >= LIKELY;
  return { low: Math.min(...h.apparent_temperature), snow, wet: falls && !snow, sunny: h.is_day.filter((up, i) => up && h.cloud_cover[i] < CLEAR).length >= SUNNY_HOURS, lean: seasonAt(date, latitude) };
};
