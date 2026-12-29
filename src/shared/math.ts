// Small maths helpers.
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Straight-line lookup through [position, value] pairs sorted by position. */
export const along = (pts: number[][], v: number) => {
  if (v <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (v - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
  return pts[pts.length - 1][1];
};
/** Smooth curve through hem, knee and thigh that never bulges past those three points. */
export const profile = (h: number, a: number[], b: number[], c: number[]) => {
  const s1 = (b[1] - a[1]) / (b[0] - a[0]), s2 = (c[1] - b[1]) / (c[0] - b[0]);
  const mid = s1 * s2 > 0 ? (2 * s1 * s2) / (s1 + s2) : 0;
  const [p, q, m0, m1] = h < b[0] ? [a, b, s1, mid] : [b, c, mid, s2];
  const w = q[0] - p[0], t = clamp((h - p[0]) / w), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p[1] + (t3 - 2 * t2 + t) * w * m0 + (3 * t2 - 2 * t3) * q[1] + (t3 - t2) * w * m1;
};
