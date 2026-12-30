// Lights him for the weather and the time of day. The weather page says what the sky is like and where the sun is; on any other page the lights stay as stage.ts sets them.
import { clamp, lerp, smooth } from '../shared/math.ts';
import { CAST } from '../shared/cast.ts';
import { type Light, type Sky } from '../shared/handoff.ts';
import { ground, key, rim } from './stage.ts';

/** The sun or moon: its color, strength and how soft its shadows are. Then the light from the sky all round, with its color from above and below. Then the light from behind that picks out his edge. */
interface Look { key: [color: string, strength: number, soft: number]; sky: [above: string, below: string, strength: number]; rim: [color: string, strength: number] }
const DAY: Record<Sky, Look> = {
  clear: { key: ['#fff8ee', 1.12, 2], sky: ['#fbf6f8', '#a87482', 0.58], rim: ['#ffe4e0', 0.6] },
  partly: { key: ['#fff6ec', 0.98, 5], sky: ['#fff4f2', '#a86a80', 0.64], rim: ['#ffd9e0', 0.6] },
  cloudy: { key: ['#eef1fa', 0.42, 11], sky: ['#f0f2fa', '#8f8492', 0.9], rim: ['#dfe4f2', 0.3] },
  fog: { key: ['#f4f4f6', 0.18, 14], sky: ['#fbfbfd', '#b4aab4', 1.02], rim: ['#ffffff', 0.45] },
  drizzle: { key: ['#dfe7f5', 0.36, 11], sky: ['#e2e9f5', '#7f7a8e', 0.84], rim: ['#d3def2', 0.38] },
  rain: { key: ['#ccd9ef', 0.3, 12], sky: ['#d2dcef', '#6e6d86', 0.78], rim: ['#c4d5f2', 0.45] },
  snow: { key: ['#f2f6ff', 0.46, 10], sky: ['#f4f8ff', '#aeb4c6', 0.92], rim: ['#e6efff', 0.5] },
  storm: { key: ['#aebcdc', 0.24, 12], sky: ['#aab6d4', '#545170', 0.68], rim: ['#a9bdea', 0.5] },
};
const MOON: Look = { key: ['#b4c6ff', 0.78, 4], sky: ['#8492cf', '#4a3560', 0.62], rim: ['#8fa9ff', 0.95] };
const CLOUDED = 0.6; // how much of the moonlight gets through anything but a clear night
/** The low sun: its own color, what it does to the sky, and the glow on his edge. */
const LOW_SUN = '#ff9448', LOW_SKY = '#ffb8a0', LOW_RIM = '#ff9a78', BOUNCED = '#f0d2ce';
const FAR = 150, LOWEST = 0.06, MOON_WAY = [0.33, 0.73, 0.6]; // how far off the light stands, how low its rays may come in, and where the moon is
const mix = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(t));

let now: Light | undefined, strength = 0, flash = 0;
export const setLight = (to: Light | undefined) => {
  if (!to) return; now = to; const { height, way } = to.sun, look = DAY[to.sky], open = to.sky === 'clear' || to.sky === 'partly' ? 1 : 0.25; // under cloud there is little of a sunset to see
  const day = smooth(-9, 6, height), low = open * (1 - smooth(3, 24, height)), dusk = open * clamp(1 - Math.abs(height) / 11), sunUp = height > -3, bounce = open * smooth(35, 75, height); // the last is light thrown back up off the ground, which fills in his face when the sun is overhead. all in degrees above the horizon
  strength = sunUp ? look.key[1] * smooth(-2, 9, height) * (1 - 0.22 * bounce) : MOON.key[1] * smooth(4, 10, -height) * (to.sky === 'clear' ? 1 : CLOUDED);
  key.color.copy(sunUp ? mix(look.key[0], LOW_SUN, low) : new THREE.Color(MOON.key[0])); key.shadow.radius = sunUp ? look.key[2] : MOON.key[2];
  const [x, y, z] = sunUp ? [way[0], Math.max(LOWEST, way[1]), way[2]] : MOON_WAY; key.position.copy(key.target.position).add(new THREE.Vector3(x, y, z).setLength(FAR));
  ground.color.copy(mix(MOON.sky[0], look.sky[0], day)).lerp(new THREE.Color(LOW_SKY), dusk * 0.6); ground.groundColor.copy(mix(MOON.sky[1], look.sky[1], day)).lerp(new THREE.Color(BOUNCED), bounce); ground.intensity = lerp(MOON.sky[2], look.sky[2], day) + bounce * 0.22;
  rim.color.copy(mix(MOON.rim[0], look.rim[0], day)).lerp(new THREE.Color(LOW_RIM), dusk); rim.intensity = lerp(MOON.rim[1], look.rim[1], day) + dusk * 0.3; if (CAST) CAST.shade.opacity = 0.12 + 0.34 * clamp(strength); moveLight(0, 0);
};
/** Lightning. */
export const strike = () => { flash = 1; };
/** Clouds crossing the sun, and lightning dying away. Called with every picture of him. */
export const moveLight = (seconds: number, dt: number) => {
  if (!now) return; const FLASH = 1.9, FADE = 4.5, PASSING = 0.3, SLOW = 0.35; flash = clamp(flash - dt * FADE);
  const cloud = now.sky === 'partly' ? PASSING * (0.5 + 0.5 * Math.sin(seconds * SLOW) * Math.sin(seconds * SLOW * 0.37 + 1)) : 0;
  key.intensity = strength * (1 - cloud) + FLASH * flash * flash;
};
