import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { PHOTO_HOURS, PRICE_MINUTES, prices } from "../pipeline/catalog.ts";
import type { SavedLook, SavedPiece } from "../pipeline/looks.ts";

const FOLDER = fileURLToPath(new URL("../looks/", import.meta.url)), TEMPLATE = fileURLToPath(new URL("../src/looks.template", import.meta.url));
const MINUTE_MS = 60_000, HOUR_MS = 60 * MINUTE_MS;
const BACKGROUNDS = ["#a9cbe8", "#efc183", "#b9c48f", "#c9bfe6", "#f0b3a4", "#a5d3c5"];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const money = (n: number) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

/** Where each piece goes: two columns either side of him, in the order they're worn, evenly spaced. All in % of a 4:5 picture. */
function layout(pieces: SavedPiece[]) {
  const SHAPE = 4 / 5, TALLEST = 27, ROOM = 88, TOP = 5, SIDES = [15.5, 84.5], TILTS = [-4, 3, -2, 4];
  const sized = pieces.map(p => { const high = Math.min(TALLEST, (p.wide / p.aspect) * SHAPE); return { p, high, wide: (high * p.aspect) / SHAPE }; });
  const columns: typeof sized[] = [[], []], total = (c: typeof sized) => c.reduce((t, s) => t + s.high, 0);
  for (const s of sized) columns[total(columns[0]) <= total(columns[1]) ? 0 : 1].push(s);
  return new Map(columns.flatMap((c, side) => {
    const GAP = 4, fit = Math.min(1, (ROOM - GAP * (c.length - 1)) / total(c)), space = (ROOM - total(c) * fit) / Math.max(1, c.length); let y = TOP + space / 2;
    return c.map((s, i) => { const h = s.high * fit, spot = { x: SIDES[side], y: y + h / 2, wide: s.wide * fit, tilt: TILTS[(i * 2 + side) % TILTS.length] }; y += h + space; return [s.p.id, spot] as const; });
  }));
}

/** Prices may be kept for ten minutes, then have to be asked for again. */
const known = new Map<number, { at: number; now: Record<string, number> }>();
async function pricesOf(look: SavedLook) {
  const fresh = known.get(look.seed) ?? { at: Date.parse(look.made), now: Object.fromEntries(look.pieces.map(p => [p.variant, p.price])) };
  if (Date.now() - fresh.at < PRICE_MINUTES * MINUTE_MS) return fresh.now;
  const now = await prices(look.pieces.map(p => p.variant)); known.set(look.seed, { at: Date.now(), now }); return now;
}

async function post(look: SavedLook, n: number) {
  const now = await pricesOf(look).catch(() => undefined), at = layout(look.pieces), dir = `/looks/${look.seed}/`, tag = (p: SavedPiece) => !now ? "See shop" : now[p.variant] === undefined ? "Sold out" : money(now[p.variant]);
  const link = (p: SavedPiece, cls: string, style: string, inner: string) => `<a class="${cls}${now && now[p.variant] === undefined ? " sold" : ""}" href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="${esc(`${p.title}, ${p.shop}, ${tag(p)}`)}" style="${style}">${inner}</a>`;
  const across = look.pieces.length > 6 ? 3 : 2, total = now ? look.pieces.reduce((t, p) => t + (now[p.variant] ?? 0), 0) : 0;
  const odd = look.pieces.length % across, span = (i: number) => i === look.pieces.length - 1 && odd === across - 1 ? " wide" : "";
  return `<article style="--c:${BACKGROUNDS[n % BACKGROUNDS.length]}">
<div class="who"><span>${esc(look.title)}<small>Outfit ${look.seed}</small></span></div>
<div class="frame"><div class="slides" tabindex="0" role="group" aria-label="Outfit ${look.seed}, 2 pictures">
<div class="slide"><img class="guy" src="${dir}guy.webp" alt="3D character wearing the outfit">${look.pieces.map(p => { const s = at.get(p.id)!; return link(p, "pc", `left:${s.x}%;top:${s.y.toFixed(1)}%;width:${s.wide.toFixed(1)}%;--r:${s.tilt}deg`, `<img src="${dir}${p.image}" alt=""><b>${tag(p)}</b>`); }).join("")}</div>
<div class="slide grid" style="--n:${across}">${look.pieces.map((p, i) => link(p, `cell${span(i)}`, "", `<span><img src="${dir}${p.image}" alt=""></span>${esc(p.shop)}<small>${tag(p)}</small>`)).join("")}</div>
</div></div>
<div class="bar"><button type="button" class="tog" aria-pressed="false" aria-label="Like"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.5 2.500 12 2.500 8.500A5 5 0 0 1 12 6.500a5 5 0 0 1 9.500 2C21.500 12 19 15.500 12 20.500Z"/></svg></button><div class="dots"><i class="on"></i><i></i></div><button type="button" class="next" aria-label="Next picture"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>
<p class="tot">Whole look: ${now ? money(total) : "prices unavailable"}</p>
<p class="match">${look.pieces.filter(p => p.shown).map(p => `<span><i style="background:${p.color}" title="Real"></i><i style="background:${p.shown}" title="Him"></i>${esc(p.shop)}</span>`).join("")}</p>
</article>`;
}

export async function looksPage() {
  const names = (await readdir(FOLDER).catch(() => [])).filter(n => /^\d+$/.test(n));
  const all = await Promise.all(names.map(n => readFile(`${FOLDER}${n}/look.json`, "utf8").then(t => JSON.parse(t) as SavedLook, () => undefined)));
  const looks = all.filter(l => !!l && Date.now() - Date.parse(l.made) < PHOTO_HOURS * HOUR_MS).map(l => l!).sort((a, b) => b.made.localeCompare(a.made)), posts: string[] = [];
  for (const [n, l] of looks.entries()) posts.push(await post(l, n));
  return (await readFile(TEMPLATE, "utf8")).replace("<!--POSTS-->", () => posts.join("\n") || `<p class="empty">No outfits yet. Run “npm run looks” to make one.</p>`);
}

/** Only pictures of saved outfits can be fetched. */
export const lookPicture = async (path: string) => { const m = /^\/looks\/(\d+)\/([a-z]+)\.webp$/.exec(path); return m ? readFile(`${FOLDER}${m[1]}/${m[2]}.webp`).catch(() => undefined) : undefined; };
