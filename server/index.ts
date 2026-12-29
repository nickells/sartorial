import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { lookPicture, looksPage } from "./looks.ts";

const PORT = Number(process.env.PORT) || 8741;
/** Only reachable from this computer. */
const HOST = "127.0.0.1";
const PAGE = fileURLToPath(new URL("../index.html", import.meta.url)), PS2_PAGE = fileURLToPath(new URL("../ps2.html", import.meta.url));

// Only the fitting room and the saved outfits exist, so nothing else in this folder can be fetched
createServer(async (req, res) => {
  const path = req.url?.split("?")[0];
  if (path === "/looks" && req.method === "GET") {
    const looks = await looksPage().catch(e => { console.error(e); return undefined; });
    return looks ? res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" }).end(looks) : res.writeHead(500).end("The outfits page failed to load");
  }
  if (path?.startsWith("/looks/") && req.method === "GET") {
    const picture = await lookPicture(path);
    return picture ? res.writeHead(200, { "content-type": "image/webp", "cache-control": "no-cache" }).end(picture) : res.writeHead(404).end("Not found");
  }
  if ((path !== "/" && path !== "/index.html" && path !== "/ps2") || req.method !== "GET") return res.writeHead(404).end("Not found");
  const page = await readFile(path === "/ps2" ? PS2_PAGE : PAGE).catch(() => undefined);
  if (!page) return res.writeHead(500).end("Run npm run build first");
  res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" }).end(page);
}).listen(PORT, HOST, () => console.log(`Fitting room: http://localhost:${PORT}`));
