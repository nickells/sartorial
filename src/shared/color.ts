// Hex colors as numbers, and moving a drawing from one color to another.
export const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
/** Moves a colour by the same amount as the base colour has moved, so thread, fades and scuffs keep their contrast in any colour. */
export const shiftFrom = (ref: string, target: string) => {
  if (ref === target) return (c: string) => c;
  const a = rgb(ref), b = rgb(target);
  return (c: string) => c[0] === '#' ? '#' + rgb(c).map((v, i) => Math.round(Math.min(255, Math.max(0, v + b[i] - a[i]))).toString(16).padStart(2, '0')).join('') : c;
};
/** Like shiftFrom, but only the lightness moves and the target keeps its own hue. For fades drawn on a color far from the target, where shifting would turn olive yellow. */
export const fadeFrom = (ref: string, target: string) => {
  const mean = (c: number[]) => (c[0] + c[1] + c[2]) / 3, base = mean(rgb(ref)), own = rgb(target), light = mean(own);
  return (c: string) => {
    if (c[0] !== '#') return c;
    const lift = mean(rgb(c)) - base, share = Math.min(1, lift > 0 ? lift / (255 - light) : -lift / Math.max(1, light)), end = lift > 0 ? 255 : 0;
    return '#' + own.map(v => Math.round(v + (end - v) * share).toString(16).padStart(2, '0')).join('');
  };
};
