// The dotted globe. It turns to whichever city is showing, and is the loader while the men get dressed: a ring round it fills as it turns, and a flight path is drawn from the last city to the new one.
import { drawBehind } from './background.ts';

/** Where there is land, one bit for each dot: rows 4 degrees apart from north to south, each going east from the date line. Made from Natural Earth's public domain map. */
const LAND = 'AADgABwFA0wH0fKw7/8/wkb//k/IA///gB+4CP//EAP/gH///kAB/0A////AAB/4AH5f/9AAB/wAGb3/6QAAH/AADB//9QAAB/gAD6f//wAAADxAAH/9//wAAAAMAAD/95//AAAAAaQAD/94d8AAAAABAAA//sGPIAAAAACQAH//AYMQAAAAAH4AP//AQAgAAAAAD8AAf+ABkAAAAAAH8AAf8AAsAAAAAAH/gAP4AABGAAAAAH/wAPwAAIEAAAAAP/AA/gAABAAAAAAf4AH9gAAdAAAAAD+AA+QAAfwAAAAD4AB8gAD/gAAAAfAAPAAA/wAAAAeAAMAADvAAAADgAAAAABgAAAHAAAAAAAAAABgAAAAAAQAAMAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHfgAh+/j4/+ef5/8A=';
export interface Spot { latitude: number; longitude: number }
interface Told { canvas?: OffscreenCanvas; ink?: string; to?: Spot; /** How full the ring is, from 0 to 1. */ progress?: number; still?: boolean }
/** Draws in the background, so it keeps turning smoothly while the men are being dressed. */
const globeWorker = (land: string, start: Spot) => {
  const ROW = 4, RAD = Math.PI / 180, bits = [...atob(land)].map(c => c.charCodeAt(0));
  type Point = [x: number, y: number, z: number];
  const dots: Point[] = [], onBall = ({ latitude, longitude }: Spot): Point => [Math.cos(latitude * RAD) * Math.sin(longitude * RAD), Math.sin(latitude * RAD), Math.cos(latitude * RAD) * Math.cos(longitude * RAD)];
  let bit = 0; for (let latitude = 90 - ROW / 2; latitude > -90; latitude -= ROW) { const n = Math.round((360 / ROW) * Math.cos(latitude * RAD)); for (let i = 0; i < n; i++, bit++) if ((bits[bit >> 3] >> (7 - (bit & 7))) & 1) dots.push(onBall({ latitude, longitude: -180 + ((i + 0.5) * 360) / n })); }
  let canvas: OffscreenCanvas, c: OffscreenCanvasRenderingContext2D, ink = '#000', still = false, drawing = false, last = 0;
  let now = start, from = now, to = now, city = onBall(start), takeoff: Point | undefined;
  let goal = 0, shown = 0, speed = 0, ring = 1; // how full the ring should be, how full it is drawn, how fast that is changing, and how strongly the ring shows
  /** Where the flight is after a share of the way: along the shortest line over the ground, and higher the longer the trip. */
  const flownTo = (a: Point, b: Point, share: number): Point => {
    const LIFT = 0.07, angle = Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))), over = Math.max(1e-4, Math.sin(angle)), p = Math.sin((1 - share) * angle) / over, q = Math.sin(share * angle) / over, up = 1 + LIFT * angle * Math.sin(Math.PI * share);
    return [0, 1, 2].map(i => (a[i] * p + b[i] * q) * up) as Point;
  };
  const draw = () => {
    const half = canvas.width / 2, r = half * 0.8, RING_AT = half * 0.94, DOT = 0.024, CITY = 0.075, HALO = 0.17, TOP = -Math.PI / 2, sinX = Math.sin(now.longitude * RAD), cosX = Math.cos(now.longitude * RAD), sinY = Math.sin(now.latitude * RAD), cosY = Math.cos(now.latitude * RAD);
    const seen = ([x, y, z]: Point) => { const side = x * cosX - z * sinX, near = x * sinX + z * cosX; return { x: half + side * r, y: half - (y * cosY - near * sinY) * r, z: y * sinY + near * cosY }; };
    const circle = (x: number, y: number, size: number, turn = 1) => { c.beginPath(); c.arc(x, y, size, TOP, TOP + turn * 2 * Math.PI); };
    c.clearRect(0, 0, canvas.width, canvas.height); c.fillStyle = c.strokeStyle = ink; c.lineCap = 'round'; c.lineWidth = r * 0.02; c.globalAlpha = 0.35; circle(half, half, r); c.stroke();
    for (const dot of dots) { const at = seen(dot); if (at.z <= 0) continue; c.globalAlpha = 0.15 + 0.5 * at.z; circle(at.x, at.y, r * DOT); c.fill(); } // fainter toward the edge
    const at = seen(city); if (at.z > 0) { c.globalAlpha = 1; circle(at.x, at.y, r * CITY); c.fill(); c.lineWidth = r * 0.035; circle(at.x, at.y, r * HALO); c.stroke(); }
    if (takeoff && ring > 0) { // the path so far, ahead of it the rest in faint dashes, and a plane at its tip
      /** The plane from above, nose to the right, about 2 units long. Drawn with a clear edge so it stands out from the land. */
      const PLANE = 0.13, OUTLINE = 'M1.1 0Q1 .16 .7 .16L.3 .16 -.25 1 -.5 1 -.22 .16 -.7 .14 -.92 .42 -1.1 .42 -.98 0 -1.1 -.42 -.92 -.42 -.7 -.14 -.22 -.16 -.5 -1 -.25 -1 .3 -.16 .7 -.16Q1 -.16 1.1 0Z';
      const PIECES = 64, line = (start: number, end: number) => { c.beginPath(); let on = false; for (let i = 0; i <= PIECES; i++) { const p = flownTo(takeoff!, city, start + ((end - start) * i) / PIECES), s = seen(p), hidden = s.z <= 0 && Math.hypot(s.x - half, s.y - half) < r; if (hidden) on = false; else if (on) c.lineTo(s.x, s.y); else { c.moveTo(s.x, s.y); on = true; } } c.stroke(); };
      c.lineWidth = r * 0.03; c.globalAlpha = 0.4 * ring; c.setLineDash([r * 0.03, r * 0.075]); line(shown, 1); c.setLineDash([]); c.lineWidth = r * 0.045; c.globalAlpha = ring; line(0, shown);
      const from = seen(takeoff); if (from.z > 0) { circle(from.x, from.y, r * CITY * 0.7); c.fill(); } const AHEAD = 0.01, tip = seen(flownTo(takeoff, city, shown)), back = seen(flownTo(takeoff, city, shown - AHEAD)), next = seen(flownTo(takeoff, city, shown + AHEAD));
      if (tip.z > 0 && shown < 1) { c.save(); c.translate(tip.x, tip.y); c.rotate(Math.atan2(next.y - back.y, next.x - back.x)); c.scale(r * PLANE, r * PLANE); c.lineJoin = 'round'; const shape = new Path2D(OUTLINE); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1; c.lineWidth = 0.5; c.stroke(shape); c.globalCompositeOperation = 'source-over'; c.globalAlpha = ring; c.fill(shape); c.restore(); }
    }
    if (ring > 0) { c.lineWidth = r * 0.055; c.globalAlpha = 0.15 * ring; circle(half, half, RING_AT); c.stroke(); if (shown > 0) { c.globalAlpha = ring; circle(half, half, RING_AT, shown); c.stroke(); } }
  };
  const step = () => {
    const FOLLOW = goal === 1 ? 8 : 3.5 /* quicker once everything is done */, FADE_S = 0.4, CLOSE = 0.001, MAX_STEP = 0.05, t = performance.now(), dt = Math.min(MAX_STEP, (t - last) / 1000); last = t;
    // Follows the real progress like a weight on a spring, so uneven steps of work still look like one steady turn
    speed += (FOLLOW * FOLLOW * (goal - shown) - 2 * FOLLOW * speed) * dt; shown = Math.min(1, Math.max(shown, shown + speed * dt)); const arrived = goal - shown < CLOSE; if (arrived) { shown = Math.max(shown, goal); speed = 0; }
    ring = Math.max(0, Math.min(1, ring + (shown === 1 ? -dt : dt) / FADE_S));
    const turned = still ? 1 : shown; now = { latitude: from.latitude + (to.latitude - from.latitude) * turned, longitude: from.longitude + (to.longitude - from.longitude) * turned };
    draw(); drawing = !arrived || ring !== (shown === 1 ? 0 : 1); if (drawing) requestAnimationFrame(step);
  };
  onmessage = ({ data }: MessageEvent<Told>) => {
    if (data.canvas) { canvas = data.canvas; c = canvas.getContext('2d')!; }
    if (data.ink) ink = data.ink;
    if (data.to) {
      const b = onBall(data.to), a = takeoff ? flownTo(takeoff, city, shown).map((v, _, p) => v / Math.hypot(...p)) as Point : city, SAME = 0.9999; // it leaves from wherever the last flight had got to
      takeoff = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < SAME ? a : undefined; city = b; from = now; still = !!data.still; goal = shown = speed = 0;
      const WHOLE = 360, around = data.to.longitude - from.longitude, short = around - WHOLE * Math.round(around / WHOLE); to = { latitude: data.to.latitude, longitude: from.longitude + short }; // the short way round
    }
    if (data.progress !== undefined) goal = Math.min(1, Math.max(goal, data.progress));
    if (!drawing) { last = performance.now(); step(); }
  };
};
/** Faces one place to begin with, which is where the first flight leaves from. */
export const makeGlobe = (canvas: HTMLCanvasElement, { latitude, longitude }: Spot) => {
  const LARGEST = 2, ink = () => getComputedStyle(canvas).color; // it is drawn sharp enough for its size as the loader
  canvas.width = canvas.height = canvas.clientWidth * LARGEST * devicePixelRatio; const tell = drawBehind<Told, [string, Spot]>(canvas, globeWorker, LAND, { latitude, longitude }), repaint = () => tell({ ink: ink() }); repaint();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', repaint);
  return {
    /** Takes the page's ink color again, after it changes. */
    repaint,
    /** Starts a new turn, with the ring empty. How far it has turned follows the ring, so it faces the place once that is full. */
    turnTo: ({ latitude, longitude }: Spot) => tell({ to: { latitude, longitude }, still: matchMedia('(prefers-reduced-motion: reduce)').matches }),
    progress: (progress: number) => tell({ progress }),
  };
};
