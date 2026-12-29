import { readFile } from "node:fs/promises";
import { chromium, type Browser, type Page } from "playwright-core";
import type { Rgb } from "./color.ts";

/** What the fitting room says he's wearing. Only the parts used here. */
export interface Outfit { looks: Record<string, { color?: string; material?: string; top?: string; sleeves?: string }>; cut: { short?: boolean }; scheme: string; [slot: string]: unknown }

const SIZE = { width: 1500, height: 1500 }, SHARP = 2;
const STAGE = "http://fitting.localhost/", BENCH = "http://bench.localhost/";
const LOAD_MS = 30_000, SETTLE_MS = 12_000;

export const openBrowser = () => chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu"] });

/** The fitting room in a hidden browser, on a dressed and still figure. */
export class Stage {
  private constructor(private page: Page) {}

  /** The same seed always gives the same outfit. */
  static async open(browser: Browser, html: string, seed: number) {
    const page = await browser.newPage({ viewport: SIZE, deviceScaleFactor: SHARP, reducedMotion: "reduce" });
    await page.route(STAGE, r => r.fulfill({ contentType: "text/html; charset=utf-8", body: html }));
    await page.addInitScript(`{
      let a = ${seed} >>> 0;
      Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      window.claude = { hot: { snapshot: f => { window.readOutfit = f; } } };
      // Keep each finished frame, so it can be read back
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, o) { return get.call(this, kind, /webgl/.test(kind) ? { ...o, preserveDrawingBuffer: true } : o); };
    }`);
    await page.goto(STAGE, { timeout: LOAD_MS });
    await page.waitForSelector("#surprise", { timeout: LOAD_MS });
    // Everything that reads the picture runs inside the page
    await page.addScriptTag({ content: `
      const SMALL = 500;
      window.frame = (w = SMALL) => { const from = document.querySelector('#stage canvas, canvas'), c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * from.height / from.width); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(from, 0, 0, c.width, c.height); return g.getImageData(0, 0, c.width, c.height); };
      window.still = async limit => {
        // He breathes even when asked to hold still, so a few changing dots are fine
        const end = performance.now() + limit, FEW = 120, STEP = 6; let same = 0, before = frame(160).data;
        while (same < 2 && performance.now() < end) { await new Promise(r => setTimeout(r, 180)); const d = frame(160).data; let moved = 0; for (let i = 0; i < d.length; i++) if (Math.abs(d[i] - before[i]) > STEP) moved++; same = moved < FEW ? same + 1 : 0; before = d; }
        return same >= 2;
      };
      window.masks = {};` });
    const stage = new Stage(page); await stage.settle(); return stage;
  }
  private settle = () => this.page.evaluate(`still(${SETTLE_MS})`);

  async surprise(): Promise<Outfit> {
    await this.page.evaluate(`document.querySelector('#surprise').click()`); await this.settle();
    await this.page.evaluate(`document.querySelector('[data-view="0"]').click()`); await this.settle();
    return this.page.evaluate(`JSON.parse(JSON.stringify(readOutfit()))`);
  }

  /** Uses the page's own "Any color" pickers. */
  async paint(colors: { tab: string; belt?: boolean; hex: string }[]) {
    for (const { tab, belt, hex } of colors) await this.page.evaluate(`{
      document.querySelector('#tab-${tab}').click(); const el = document.querySelector('#any-${belt ? "beltcolor" : "color"}');
      if (el) { el.value = '${hex}'; el.dispatchEvent(new Event('change', { bubbles: true })); }
    }`);
    await this.settle();
  }

  /** Finds a piece in the picture by changing only its color and seeing what moves. Returns its share of the picture. */
  async find(id: string, tab: string, belt: boolean, hex: string): Promise<number> {
    const OPPOSITE = hex.slice(1).match(/../g)!.reduce((sum, v) => sum + parseInt(v, 16), 0) > 380 ? "#101418" : "#f4f0ea";
    await this.paint([{ tab, belt, hex }]); // opening its tab can move the camera, so do that first
    await this.page.evaluate(`window.first = frame()`);
    await this.paint([{ tab, belt, hex: OPPOSITE }]);
    const share = await this.page.evaluate(`{
      const a = first.data, b = frame().data, at = []; let solid = 0;
      for (let i = 0; i < a.length; i += 4) { if (a[i + 3] > 250) solid++; if (a[i + 3] > 250 && Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 90) at.push(i); }
      masks[${JSON.stringify(id)}] = at; at.length / Math.max(1, solid);
    }`) as number;
    await this.paint([{ tab, belt, hex }]);
    return share;
  }
  /** The color a piece appears to be, lighting and all. */
  see = (id: string): Promise<Rgb> => this.page.evaluate(`{ const d = frame().data, at = masks[${JSON.stringify(id)}], mid = k => { const v = at.map(i => d[i + k]).sort((a, b) => a - b); return v[v.length >> 1]; }; [mid(0), mid(1), mid(2)]; }`);

  /** Him on his stand, trimmed, with nothing behind. */
  async photo(tall: number): Promise<Buffer> {
    const url = await this.page.evaluate(`{
      const from = document.querySelector('#stage canvas, canvas'), d = frame(700), { width: w, height: h, data } = d; let x0 = w, x1 = 0, y0 = h, y1 = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const k = from.width / w, c = document.createElement('canvas'), sw = (x1 - x0 + 2) * k, sh = (y1 - y0 + 2) * k; c.height = ${tall}; c.width = Math.round(${tall} * sw / sh);
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(from, (x0 - 1) * k, (y0 - 1) * k, sw, sh, 0, 0, c.width, c.height); c.toDataURL('image/webp', 0.9);
    }`) as string;
    return Buffer.from(url.split(",")[1], "base64");
  }
  close = () => this.page.close();
}

export interface Cutout { color: Rgb; /** How much of it is close to that color. Low for prints and mixed colors. */ even: number; aspect: number; webp: Buffer }

/** A blank page for reading and shrinking photos, so no image library is needed. */
export class Bench {
  private constructor(private page: Page) {}
  static async open(browser: Browser) {
    const page = await browser.newPage(); await page.route(BENCH, r => r.fulfill({ contentType: "text/html", body: "<!DOCTYPE html>" })); await page.goto(BENCH); return new Bench(page);
  }
  async read(file: string, longest: number): Promise<Cutout> {
    const png = (await readFile(file)).toString("base64");
    const r = await this.page.evaluate(`(async () => {
      const img = new Image(); img.src = 'data:image/png;base64,${png}'; await img.decode();
      const k = Math.min(1, ${longest} / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height).data, groups = new Map();
      // The commonest color, not the average: a white logo or a dark button shouldn't shift it
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 240) { const key = (d[i] >> 5) << 10 | (d[i + 1] >> 5) << 5 | d[i + 2] >> 5; const q = groups.get(key) ?? [0, 0, 0, 0]; q[0]++; q[1] += d[i]; q[2] += d[i + 1]; q[3] += d[i + 2]; groups.set(key, q); }
      const all = [...groups.values()].sort((a, b) => b[0] - a[0]), top = all[0], mean = q => [q[1] / q[0], q[2] / q[0], q[3] / q[0]], main = mean(top), NEAR = 62;
      let n = 0, total = 0; const sum = [0, 0, 0];
      for (const q of all) { total += q[0]; const m = mean(q); if (Math.hypot(m[0] - main[0], m[1] - main[1], m[2] - main[2]) < NEAR) { n += q[0]; sum[0] += q[1]; sum[1] += q[2]; sum[2] += q[3]; } }
      return { color: sum.map(v => v / n), even: n / total, aspect: c.width / c.height, webp: c.toDataURL('image/webp', 0.86).split(',')[1] };
    })()`) as Omit<Cutout, "webp"> & { webp: string };
    return { ...r, webp: Buffer.from(r.webp, "base64") };
  }
}
