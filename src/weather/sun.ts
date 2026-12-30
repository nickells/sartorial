// Where the sun is in the sky, from a place and a time.
export interface Sun { /** Degrees above the horizon. It rises and sets at about -0.8. */ height: number; /** Which way it is, as seen on the page: right, up and toward the viewer, together one unit long. */ way: [x: number, y: number, z: number] }
export const RISES_AT = -0.833; // degrees. Not 0, because the air bends its light and its top edge shows first

/** The usual short formulas from the Astronomical Almanac, good to a small part of a degree. */
export const sunAt = (date: Date, latitude: number, longitude: number): Sun => {
  const RAD = Math.PI / 180, DAY_MS = 86_400_000, Y2K = Date.UTC(2000, 0, 1, 12), days = (date.getTime() - Y2K) / DAY_MS;
  const orbit = (357.529 + 0.98560028 * days) * RAD, along = (280.459 + 0.98564736 * days + 1.915 * Math.sin(orbit) + 0.02 * Math.sin(2 * orbit)) * RAD, tilt = 23.439 * RAD;
  const over = Math.asin(Math.sin(tilt) * Math.sin(along)); // the latitude it is straight above
  const turned = (280.46062 + 360.98564737 * days + longitude) * RAD - Math.atan2(Math.cos(tilt) * Math.sin(along), Math.cos(along)), here = latitude * RAD; // how far the place has turned past its midday
  const up = Math.sin(here) * Math.sin(over) + Math.cos(here) * Math.cos(over) * Math.cos(turned), east = -Math.cos(over) * Math.sin(turned), north = Math.cos(here) * Math.sin(over) - Math.sin(here) * Math.cos(over) * Math.cos(turned);
  const facing = here > over ? 1 : -1; // we look at him with the midday sun behind us: northward in the north, southward in the south
  return { height: Math.asin(up) / RAD, way: [east * facing, up, -north * facing] };
};
