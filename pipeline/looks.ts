/**
 * Makes shoppable outfit posts with no hand work:
 *   npm run looks            one random outfit
 *   npm run looks -- 3       three of them
 *   npm run looks -- --seed 42   the same outfit every time
 * Rolls an outfit, finds a real version of each piece, recolors him to match what was found, and saves the post.
 */
import { execFile } from "node:child_process";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { PHOTO_HOURS, search, type Offer } from "./catalog.ts";
import { basicOf, distance, nameOf, toHex, toRgb, type Rgb } from "./color.ts";
import { KEEP_COLOR, KINDS, VARIANTS, NEVER, type Kind } from "./pieces.ts";
import { Bench, openBrowser, Stage, type Cutout, type Outfit } from "./stage.ts";

const run = promisify(execFile), here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const OUT = here("../looks/"), WORK = here("../node_modules/.cache/looks/"), CUTTER = `${WORK}cutout`;
/** Photos tried per piece, and their size. */
const TRIES = 8, PHOTOS_EACH = 2, PHOTO_WIDTH = 900, SAVED_SIZE = 640, GUY_TALL = 1500;
/** The smallest share of him a piece can cover and still be worth showing. */
const SEEN = 0.002;
/** Times he's recolored and looked at again, and how close is close enough. */
const PASSES = 4, CLOSE = 0.02, HOUR_MS = 3_600_000;

export interface SavedPiece extends Pick<Offer, "variant" | "title" | "shop" | "url" | "price"> { id: string; image: string; aspect: number; wide: number; wanted: string; color: string; shown: string; off: number }
export interface SavedLook { seed: number; made: string; title: string; pieces: SavedPiece[]; missing: string[] }

interface Worn { id: string; tab: string; belt: boolean; hex: string; kind: Kind }
const SLOTS = ["hat", "glasses", "coat", "outer", "vest", "mid", "shirt", "tee", "scarf", "chain", "watch", "bag", "belt", "fabric", "shoe"];

const SHORTS: Record<string, RegExp> = { cargo: /cargo.*short|short.*cargo/i, raw: /(denim|jean).*short|short.*denim|jorts?/i, washed: /(denim|jean).*short|short.*denim|jorts?/i };

function wearing(o: Outfit): Worn[] {
  return SLOTS.map(slot => ({ slot, id: String(o[slot] ?? "none") })).filter(({ id }) => id in KINDS && o.looks[id]?.color).map(({ slot, id }) => {
    const kind: Kind = { ...KINDS[id], ...VARIANTS[`${id}:${o.looks[id].sleeves}`], ...VARIANTS[`${id}:${o.looks[id].material}`] }, short = slot === "fabric" && id !== "gym" && o.cut.short;
    return { id, tab: slot === "fabric" || slot === "belt" ? "pants" : slot, belt: slot === "belt", hex: o.looks[id].color!, kind: short ? { ...kind, words: `${id === "raw" || id === "washed" ? "denim" : id} shorts`, must: SHORTS[id] ?? /short/i, not: /shirt|sleeve|jogger/i } : kind };
  });
}

const MATERIAL_WORDS: Record<string, string> = { flannel: "flannel", linen: "linen", chambray: "chambray", tweed: "tweed", corduroy: "corduroy", suede: "suede", waxed: "waxed", herringbone: "herringbone", stripe: "striped", wide: "wide striped", paisley: "paisley", hawaiian: "hawaiian", dot: "polka dot", straw: "straw", check: "plaid" };

interface Match { offer: Offer; cut: Cutout }
interface Person { ok: boolean; faces?: number; people?: number; hands?: number; things?: number }

async function match(w: Worn, material: string | undefined, dir: string, bench: Bench, used: Set<string>): Promise<Match | undefined> {
  const color = nameOf(w.hex), words = [KEEP_COLOR.has(w.id) ? "" : color, MATERIAL_WORDS[material ?? ""] ?? "", w.kind.words].filter(Boolean).join(" ");
  const right = (o: Offer) => w.kind.must.test(o.title) && !w.kind.not?.test(o.title) && !NEVER.test(o.title) && !used.has(o.variant);
  let best: { m: Match; score: number } | undefined;
  // Good shops in the right color, then any shop in the right color, then good shops in whatever color they have
  const colors = KEEP_COLOR.has(w.id) ? undefined : basicOf(color);
  for (const [round, { everywhere, colors: only }] of [{ everywhere: false, colors }, { everywhere: true, colors }, { everywhere: false, colors: undefined }].entries()) {
    if (round === 2 && !colors) break;
    const RATED = 3, offers = (await search(`men's ${words}`, { everywhere, colors: only })).filter(right).filter(o => !everywhere || o.ratings >= RATED).slice(0, TRIES);
    if (!offers.length) continue;
    // The first photo is often of a model, so the next one gets a look too
    const files = await Promise.all(offers.flatMap((offer, i) => offer.photos.slice(0, PHOTOS_EACH).map((photo, k) => ({ offer, i, photo, k }))).map(async ({ offer, i, photo, k }) => {
      const url = new URL(photo); url.searchParams.set("width", String(PHOTO_WIDTH));
      const got = await fetch(url).catch(() => undefined); if (!got?.ok) return;
      const file = `${dir}${w.id}-${round}-${i}${k}`; await writeFile(`${file}.jpg`, Buffer.from(await got.arrayBuffer())); return { offer, file, rank: i + k };
    }));
    const ready = files.filter(f => !!f); if (!ready.length) continue;
    const { stdout } = await run(CUTTER, ready.flatMap(f => [`${f.file}.jpg`, `${f.file}.png`]));
    const seen = stdout.trim().split("\n").map(l => JSON.parse(l) as Person);
    for (const [i, f] of ready.entries()) {
      const p = seen[i]; if (!p.ok || p.faces || p.people) continue; // clothes only: nobody to crop out
      const cut = await bench.read(`${f.file}.png`, SAVED_SIZE);
      // Close in color, one plain color, one object, no hands, and high in the search results
      const off = KEEP_COLOR.has(w.id) ? 0 : distance(cut.color, toRgb(w.hex)), score = off * 3 + (1 - cut.even) * 0.5 + ((p.things ?? 1) > 1 ? 0.12 : 0) + (p.hands ? 0.2 : 0) + f.rank * 0.03 + (everywhere ? 0.15 : 0);
      if (!best || score < best.score) best = { m: { offer: f.offer, cut }, score };
    }
    const GOOD = 0.5; if (best && best.score < GOOD) break;
  }
  return best?.m;
}

/** Nudges each piece's color until the picture of it matches the real one, since light and fabric change how a color looks. */
async function recolor(stage: Stage, jobs: { w: Worn; goal: Rgb }[]) {
  const now = new Map(jobs.map(j => [j.w.id, [...j.goal] as Rgb])), best = new Map<string, { off: number; hex: string; shown: Rgb }>();
  const paint = (hexOf: (id: string) => string) => stage.paint(jobs.map(({ w }) => ({ tab: w.tab, belt: w.belt, hex: hexOf(w.id) })));
  for (let pass = 0; pass < PASSES; pass++) {
    await paint(id => toHex(now.get(id)!));
    let done = true;
    for (const { w, goal } of jobs) {
      const shown = await stage.see(w.id), c = now.get(w.id)!, off = distance(shown, goal);
      if (off < (best.get(w.id)?.off ?? Infinity)) best.set(w.id, { off, hex: toHex(c), shown });
      if (off > CLOSE) { done = false; now.set(w.id, c.map((v, i) => Math.min(255, Math.max(0, v + (goal[i] - shown[i]) * 0.9))) as Rgb); }
    }
    if (done) break;
  }
  await paint(id => best.get(id)!.hex); return best;
}

const TOPS = ["duster", "overcoat", "parka", "mackinaw", "blazer", "trucker", "chore", "barn", "field", "bomber", "leather", "shearling", "shell", "fleece", "puffer", "rain", "quilted", "suit", "fishing", "cardigan", "crewneck", "fisherman", "turtleneck", "hoodie", "oxford", "tee", "tank"];
const LEGS = ["raw", "washed", "chino", "wool", "corduroy", "cargo", "gym"];
const CALLED: Record<string, string> = { duster: "long coat", oxford: "shirt", trucker: "denim jacket", chore: "chore coat", barn: "barn coat", mackinaw: "mackinaw wool jacket", field: "field jacket", leather: "leather jacket", shearling: "shearling bomber", shell: "track jacket", fleece: "patterned fleece", parka: "down parka", rain: "rain jacket", quilted: "quilted vest", suit: "suit vest", fishing: "fishing vest", crewneck: "crew neck sweater", fisherman: "fisherman sweater", tee: "T-shirt", tank: "tank top", raw: "jeans", washed: "jeans", chino: "chinos", wool: "trousers", corduroy: "corduroy pants", cargo: "cargo pants", gym: "gym shorts" };
/** Named for what was really found, since its colors can differ from the ones he started in. */
function titleOf(found: { w: Worn; m: Match }[]) {
  const [top, legs] = [TOPS, LEGS].map(list => list.map(id => found.find(f => f.w.id === id)).find(f => !!f));
  const said = [top, legs].filter(f => !!f).map(f => { const name = f.w.kind.words.endsWith("shorts") ? f.w.kind.words.replace("athletic ", "") : f.w.kind.called ?? CALLED[f.w.id] ?? f.w.id; return `${nameOf(toHex(f.m.cut.color))} ${name}`; }).join(", ");
  return said ? said[0].toUpperCase() + said.slice(1) : "Random outfit";
}

async function make(seed: number, browser: Awaited<ReturnType<typeof openBrowser>>, bench: Bench, html: string): Promise<SavedLook> {
  const stage = await Stage.open(browser, html, seed), outfit = await stage.surprise(), all = wearing(outfit), worn: Worn[] = [];
  for (const w of all) if (await stage.find(w.id, w.tab, w.belt, w.hex) > SEEN) worn.push(w);
  console.log(`#${seed}: ${worn.map(w => `${KEEP_COLOR.has(w.id) ? "" : nameOf(w.hex) + " "}${w.id}`).join(", ")}`);
  const dir = `${OUT}${seed}/`, work = `${WORK}${seed}/`; await rm(work, { recursive: true, force: true }); await mkdir(dir, { recursive: true }); await mkdir(work, { recursive: true });
  const found: { w: Worn; m: Match }[] = [], missing: string[] = [], used = new Set<string>();
  for (const w of worn) {
    const m = await match(w, outfit.looks[w.id]?.material, work, bench, used).catch(e => { console.log(`  ${w.id}: ${e instanceof Error ? e.message : e}`); return undefined; });
    if (!m) { missing.push(w.id); continue; }
    used.add(m.offer.variant); found.push({ w, m }); console.log(`  ${w.id}: ${m.offer.title}, ${m.offer.shop}, $${m.offer.price}`);
  }
  const best = await recolor(stage, found.filter(f => !KEEP_COLOR.has(f.w.id)).map(f => ({ w: f.w, goal: f.m.cut.color })));
  await writeFile(`${dir}guy.webp`, await stage.photo(GUY_TALL)); await stage.close(); await rm(work, { recursive: true, force: true });
  const pieces: SavedPiece[] = [];
  for (const { w, m } of found) {
    await writeFile(`${dir}${w.id}.webp`, m.cut.webp); const b = best.get(w.id), { variant, title, shop, url, price } = m.offer;
    pieces.push({ id: w.id, variant, title, shop, url, price, image: `${w.id}.webp`, aspect: m.cut.aspect, wide: w.kind.wide, wanted: w.hex, color: toHex(m.cut.color), shown: b ? toHex(b.shown) : "", off: b?.off ?? 0 });
  }
  const look: SavedLook = { seed, made: new Date().toISOString(), title: titleOf(found), pieces, missing };
  await writeFile(`${dir}look.json`, JSON.stringify(look, null, 1)); return look;
}

/** Shop photos may only be kept for a day, so older posts are cleared. The seed in the folder's name can make one again. */
async function clearOld() {
  for (const name of await readdir(OUT).catch(() => [])) if (/^\d+$/.test(name) && Date.now() - (await stat(`${OUT}${name}`)).mtimeMs > PHOTO_HOURS * HOUR_MS) await rm(`${OUT}${name}`, { recursive: true });
}

const args = process.argv.slice(2), at = args.indexOf("--seed"), MAX_SEED = 100_000, MOST = 5;
const seeds = at >= 0 ? [Number(args[at + 1])] : Array.from({ length: Math.min(MOST, Number(args[0]) || 1) }, () => Math.floor(Math.random() * MAX_SEED));
if (seeds.some(s => !Number.isInteger(s) || s < 0)) throw new Error("The seed must be a whole number");
await mkdir(WORK, { recursive: true }); await clearOld();
const source = here("cutout.swift"), age = (f: string) => stat(f).then(s => s.mtimeMs, () => 0);
if (await age(CUTTER) < await age(source)) await run("swiftc", ["-O", source, "-o", CUTTER]);
const browser = await openBrowser();
try {
  const bench = await Bench.open(browser), html = await readFile(here("../index.html"), "utf8");
  for (const seed of seeds) { const l = await make(seed, browser, bench, html); console.log(`  Done: ${l.pieces.length} pieces, $${l.pieces.reduce((t, p) => t + p.price, 0).toFixed(2)}${l.missing.length ? `. Nothing suitable for: ${l.missing.join(", ")}` : ""}`); }
} finally { await browser.close(); }
