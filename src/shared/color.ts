// Hex colors as numbers, and moving a drawing from one color to another.
export const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
/** Moves a colour by the same amount as the base colour has moved, so thread, fades and scuffs keep their contrast in any colour. */
export const shiftFrom = (ref: string, target: string) => {
  if (ref === target) return (c: string) => c;
  const a = rgb(ref), b = rgb(target);
  return (c: string) => c[0] === '#' ? '#' + rgb(c).map((v, i) => Math.round(Math.min(255, Math.max(0, v + b[i] - a[i]))).toString(16).padStart(2, '0')).join('') : c;
};
