// What fills the air behind the men, above the ground they stand on: rain, snow, fog, clouds, stars or the glow of the sun.
import { type Light } from '../shared/handoff.ts';
import { drawBehind } from './background.ts';

interface Told { canvas?: OffscreenCanvas; size?: { w: number; h: number; ratio: number; /** How far down the ground starts. */ horizon: number }; light?: Light; still?: boolean; strike?: boolean }
const skyWorker = () => {
  interface Bit { x: number; y: number; near: number; turn: number }
  /** How much of each there is: bits falling for every million square pixels, soft clouds, and how strongly those show. */
  const AIR: Record<Light['sky'], { rain?: number; snow?: number; clouds?: number; thick?: number }> = { clear: {}, partly: { clouds: 4, thick: 0.2 }, cloudy: { clouds: 8, thick: 0.24 }, fog: { clouds: 12, thick: 0.5 }, drizzle: { rain: 130, clouds: 6, thick: 0.16 }, rain: { rain: 330, clouds: 7, thick: 0.18 }, snow: { snow: 260, clouds: 6, thick: 0.18 }, storm: { rain: 480, clouds: 8, thick: 0.2 } };
  const STARS = 150, MILLION = 1e6, FULL = 2 * Math.PI;
  let c: OffscreenCanvasRenderingContext2D, canvas: OffscreenCanvas, w = 1, h = 1, ratio = 1, horizon = 1, light: Light | undefined, next: Light | undefined, still = false, shown = 0, flash = 0, last = 0, going = false;
  let bits: Bit[] = [], clouds: Bit[] = [], stars: Bit[] = [], splashes: { x: number; y: number; near: number; age: number }[] = [];
  const scatter = (n: number): Bit[] => Array.from({ length: Math.round(n) }, () => ({ x: Math.random(), y: Math.random(), near: Math.random(), turn: Math.random() * FULL }));
  const begin = () => {
    light = next; if (!light) return; const air = AIR[light.sky], area = (w * h) / MILLION;
    bits = scatter((air.rain ?? air.snow ?? 0) * area).sort((a, b) => a.near - b.near); clouds = scatter(air.clouds ?? 0); stars = light.sky !== 'clear' && light.sky !== 'partly' ? [] : scatter(STARS * area * (light.sky === 'clear' ? 1 : 0.4));
  };
  const glow = (x: number, y: number, r: number, color: string, strength: number) => { const g = c.createRadialGradient(x, y, 0, x, y, r); for (const [at, part] of [[0, 1], [0.5, 0.45], [1, 0]]) g.addColorStop(at, `rgba(${color},${strength * part})`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const draw = (t: number, dt: number) => {
    c.setTransform(ratio, 0, 0, ratio, 0, 0); c.clearRect(0, 0, w, h); if (!light) return; const { sky, sun: { height, way } } = light, air = AIR[sky], ramp = (a: number, b: number) => { const v = Math.min(1, Math.max(0, (height - a) / (b - a))); return v * v * (3 - 2 * v); }, day = ramp(-9, 6), dark = 1 - ramp(-12, -4), mix = (a: number[], b: number[], v: number) => a.map((n, i) => Math.round(n + (b[i] - n) * v)).join(); c.globalAlpha = shown; c.save(); if (sky !== 'fog') { c.beginPath(); c.rect(0, 0, w, horizon); c.clip(); } // what is far away stays behind the ground. The ramps are in degrees of the sun's height
    if (height > -7 && (sky === 'clear' || sky === 'partly')) { // the sun's glow: wide, faint and white when it is high, and deep and orange down by the horizon
      const high = ramp(2, 26), SIZE = 0.72, breathe = 1 + 0.03 * Math.sin(t * 0.6), up = Math.min(1, Math.max(-0.1, height / 55));
      glow(w * (0.5 + 0.48 * way[0]), horizon * (1 - 1.05 * up), Math.max(w, h) * SIZE * breathe, mix([255, 152, 84], [255, 250, 236], high), (0.62 - 0.2 * high) * ramp(-7, 1) * (sky === 'clear' ? 1 : 0.6));
    }
    if (dark > 0) for (const s of stars) { c.fillStyle = `rgba(255,255,255,${dark * (0.25 + 0.55 * s.near * (0.65 + 0.35 * Math.sin(t * (0.6 + s.near) + s.turn)))})`; c.beginPath(); c.arc(s.x * w, s.y * horizon, 0.5 + 1.1 * s.near, 0, FULL); c.fill(); }
    for (const b of clouds) { const r = Math.max(w * 0.18, 170) * (0.7 + 0.8 * b.near), DRIFT = 9, low = sky === 'fog' ? 0.25 + 0.75 * b.y : 0.45 * b.y; b.x += (dt * DRIFT * (0.5 + b.near)) / w; const over = r / w; if (b.x > 1 + over) b.x = -over; c.save(); c.translate(b.x * w, low * h); c.scale(1, 0.42); glow(0, 0, r, mix([150, 160, 205], [255, 255, 255], day), (air.thick ?? 0) * (0.6 + 0.4 * day)); c.restore(); }
    c.restore(); const landing = (b: Bit) => horizon + (h - horizon) * b.near; // nearer drops land nearer to us
    if (air.rain) {
      const FALL = 900, SLANT = 0.16, LONG = 0.024; c.strokeStyle = '#fff'; c.lineCap = 'round'; // pixels a second, sideways for each one down, and seconds of fall each streak covers
      for (const b of bits) { const speed = FALL * (0.6 + 0.7 * b.near); b.y += (speed * dt) / h; b.x -= (speed * SLANT * dt) / w; if (b.y * h > landing(b)) { splashes.push({ x: b.x * w, y: landing(b), near: b.near, age: 0 }); b.y = -0.08 * Math.random(); b.x = Math.random() * 1.2; } const x = b.x * w, y = b.y * h, long = speed * LONG * (0.7 + 0.6 * b.near); c.globalAlpha = shown * (0.18 + 0.42 * b.near); c.lineWidth = 0.8 + 0.9 * b.near; c.beginPath(); c.moveTo(x, y); c.lineTo(x + long * SLANT, y - long); c.stroke(); }
      const SPREAD_S = 0.4, FLAT = 0.3; splashes = splashes.filter(s => (s.age += dt / SPREAD_S) < 1); c.lineWidth = 1; // each leaves a ring that widens and fades
      for (const s of splashes) { const r = (3 + 11 * s.near) * Math.sqrt(s.age); c.globalAlpha = shown * 0.55 * (1 - s.age); c.beginPath(); c.ellipse(s.x, s.y, r, r * FLAT, 0, 0, FULL); c.stroke(); }
    } else if (air.snow) {
      const FALL = 46, SWAY = 14; c.fillStyle = '#fff';
      for (const b of bits) { b.y += (FALL * (0.5 + b.near) * dt) / h; if (b.y * h > landing(b)) { b.y = -0.02; b.x = Math.random(); } c.globalAlpha = shown * (0.4 + 0.55 * b.near); c.beginPath(); c.arc(b.x * w + SWAY * Math.sin(t * (0.5 + 0.5 * b.near) + b.turn), b.y * h, 1 + 2.6 * b.near * b.near, 0, FULL); c.fill(); }
    }
    if (flash > 0) { const BRIGHT = 0.55; c.globalAlpha = BRIGHT * flash * flash; c.fillStyle = '#eef2ff'; c.fillRect(0, 0, w, h); }
  };
  const step = () => {
    const FADE_S = 0.6, FLASH_FADE = 4.5, MAX_STEP = 0.05, t = performance.now(), dt = Math.min(MAX_STEP, (t - last) / 1000); last = t; flash = Math.max(0, flash - dt * FLASH_FADE);
    // One sky fades out before the next fades in
    if (next !== light) { shown -= dt / FADE_S; if (shown <= 0 || still) { shown = 0; begin(); } } else shown = still ? 1 : Math.min(1, shown + dt / FADE_S);
    if (still) shown = 1; draw(t / 1000, still ? 0 : dt); going = !still && !!light; if (going) requestAnimationFrame(step);
  };
  onmessage = ({ data }: MessageEvent<Told>) => {
    if (data.canvas) { canvas = data.canvas; c = canvas.getContext('2d')!; }
    if (data.size) { ({ w, h, ratio, horizon } = data.size); splashes = []; canvas.width = w * ratio; canvas.height = h * ratio; }
    if (data.light) { if (light && data.light.sky === light.sky && next === light) light = next = data.light; /* only the time moved on */ else next = data.light; still = !!data.still; if (!light) begin(); }
    if (data.strike) flash = 1;
    if (!going && light) { last = performance.now(); step(); }
  };
};
export const makeSky = (canvas: HTMLCanvasElement, ground: HTMLElement) => {
  const SHARPEST = 1.5, tell = drawBehind<Told, []>(canvas, skyWorker), calm = matchMedia('(prefers-reduced-motion: reduce)'); // soft shapes don't need every pixel of a sharp screen
  const measured = new ResizeObserver(() => tell({ size: { w: canvas.clientWidth, h: canvas.clientHeight, ratio: Math.min(devicePixelRatio, SHARPEST), horizon: ground.offsetTop } })); measured.observe(canvas); measured.observe(ground);
  return { show: (light: Light) => tell({ light, still: calm.matches }), strike: () => tell({ strike: true }), calm };
};
