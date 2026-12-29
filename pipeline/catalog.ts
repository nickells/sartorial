import { SHOPS } from "./shops.ts";

/**
 * Shopify's public product search for shopping assistants. No account needed.
 * Its rules (https://shopify.dev/docs/agents/catalog#usage-guidelines): photos may be kept for 24 hours and
 * prices for 10 minutes, links must stay as given, and only ask for what is needed.
 */
const ENDPOINT = "https://catalog.shopify.com/api/ucp/mcp";
/** Shopify's own example profile, for tools without one of their own. */
const PROFILE = "https://shopify.dev/ucp/agent-profiles/examples/2026-08-25/valid-with-capabilities.json";
export const PRICE_MINUTES = 10, PHOTO_HOURS = 24;
const PAUSE_MS = 1200, TIMEOUT_MS = 20_000, RESULTS = 20, MAX_WAIT_SECONDS = 60;
const CENTS = 100;

export interface Offer { variant: string; title: string; shop: string; url: string; price: number; photos: string[]; ratings: number }
interface Media { type: string; url: string }
interface Variant { id: string; url: string; source?: string; price: { amount: number; currency: string }; availability?: { available?: boolean }; media?: Media[]; seller?: { name?: string }; eligible?: { native_checkout?: boolean } }
interface Product { title: string; media?: Media[]; variants?: Variant[]; rating?: { count?: number } }

const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));
let last = 0;

async function ask(tool: string, catalog: object): Promise<Product[]> {
  for (let retry = 0; ; retry++) {
    await sleep(Math.max(0, last + PAUSE_MS - Date.now())); last = Date.now();
    const answer = await fetch(ENDPOINT, {
      method: "POST", signal: AbortSignal.timeout(TIMEOUT_MS), headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: tool, arguments: { meta: { "ucp-agent": { profile: PROFILE } }, catalog: { context: { address_country: "US", currency: "USD", language: "en" }, ...catalog } } } }),
    });
    if (answer.status === 429 && !retry) { await sleep(Math.min(MAX_WAIT_SECONDS, Number(answer.headers.get("retry-after")) || MAX_WAIT_SECONDS) * 1000); continue; }
    if (!answer.ok) throw new Error(`The product search answered ${answer.status}`);
    const body = await answer.json() as { error?: { message: string }; result?: { structuredContent?: { products?: Product[] } } };
    if (body.error) throw new Error(`The product search said: ${body.error.message}`);
    return body.result?.structuredContent?.products ?? [];
  }
}

const TEXT: Record<string, string> = { "&amp;": "&", "&#39;": "’", "&quot;": "\"" };
const plain = (s: string) => s.replace(/&amp;|&#39;|&quot;/g, m => TEXT[m]).trim();

function offerOf(p: Product): Offer | undefined {
  const v = p.variants?.find(v => v.availability?.available !== false && v.price.currency === "USD");
  // Listings from outside Shopify don't allow their photos to be cut out
  if (!v || v.source === "external" || v.id.includes("ExternalVariant")) return;
  const photos = [...new Set([...(v.media ?? []), ...(p.media ?? [])].filter(m => m.type === "image" && new URL(m.url).host === "cdn.shopify.com").map(m => m.url))];
  if (!photos.length) return;
  return { variant: v.id, title: plain(p.title), shop: plain(v.seller?.name ?? new URL(v.url).host.replace(/^www\./, "")), url: v.url, price: v.price.amount / CENTS, photos, ratings: p.rating?.count ?? 0 };
}

/** Colors is a list of Shopify's own basic color names. A listing that never says its color is left out when it's used. */
export async function search(query: string, { everywhere = false, colors }: { everywhere?: boolean; colors?: string[] } = {}): Promise<Offer[]> {
  const found = await ask("search_catalog", { query, filters: { available: true, ships_to: { country: "US" }, ...(everywhere ? {} : { shops: SHOPS }), ...(colors ? { attributes: [{ name: "Color", values: colors }] } : {}) }, pagination: { limit: RESULTS } });
  return found.map(offerOf).filter(o => !!o);
}

/** Today's price for each listing. One that's gone or sold out is left out. */
export async function prices(variants: string[]): Promise<Record<string, number>> {
  const found = await ask("lookup_catalog", { ids: variants }), wanted = new Set(variants);
  return Object.fromEntries(found.flatMap(p => p.variants ?? []).filter(v => wanted.has(v.id) && v.price.currency === "USD" && v.availability?.available !== false).map(v => [v.id, v.price.amount / CENTS]));
}
