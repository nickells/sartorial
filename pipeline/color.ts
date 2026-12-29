export type Rgb = [number, number, number];

export const toHex = (c: Rgb) => "#" + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
export const toRgb = (hex: string): Rgb => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

/** Oklab: a color space where equal distances look equally different. */
function lab(c: Rgb): Rgb {
  const [r, g, b] = c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
/** 0 is identical. Under about 0.05 is hard to tell apart side by side. */
export const distance = (a: Rgb, b: Rgb) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

const NAMES: Record<string, string> = {
  black: "#232226", charcoal: "#3f3e43", grey: "#85868b", white: "#f2f0ec", cream: "#ddd2bd", tan: "#a98555", camel: "#ab8352", khaki: "#b39d74", brown: "#63361f", olive: "#5a5d40",
  navy: "#2b3553", blue: "#3458b0", "light blue": "#93b3d9", green: "#3f6148", burgundy: "#602431", red: "#aa2b2f", rust: "#a0522f", orange: "#dc6529", yellow: "#d4aa34", mustard: "#be8f36", pink: "#dc98ab", purple: "#73599a", teal: "#1f6f74",
};
/** The nearest of Shopify's basic colors, for its color filter. */
const BASIC: Record<string, string[]> = {
  black: ["Black"], charcoal: ["Gray", "Black"], grey: ["Gray"], white: ["White"], cream: ["Beige", "White"], tan: ["Beige", "Brown"], camel: ["Beige", "Brown"], khaki: ["Beige", "Green"], brown: ["Brown"], olive: ["Green"],
  navy: ["Navy", "Blue"], blue: ["Blue"], "light blue": ["Blue"], green: ["Green"], burgundy: ["Red", "Purple"], red: ["Red"], rust: ["Orange", "Red", "Brown"], orange: ["Orange"], yellow: ["Yellow"], mustard: ["Yellow", "Gold"], pink: ["Pink"], purple: ["Purple"], teal: ["Blue", "Green"],
};
export const basicOf = (name: string) => BASIC[name];
export const nameOf = (hex: string) => Object.entries(NAMES).map(([name, c]) => ({ name, far: distance(toRgb(c), toRgb(hex)) })).sort((a, b) => a.far - b.far)[0].name;
