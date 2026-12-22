import puppeteer from "@cloudflare/puppeteer";
import type { Env } from "../env";
import { sha256 } from "./ids";
import { publicUrl, resolvesPublic } from "./destination";

const WIDTH = 1280;
const HEIGHT = 800;

async function render(browser: Fetcher, url: string) {
  const session = await puppeteer.launch(browser);
  try {
    const page = await session.newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT });
    // Toda requisição da página passa pela mesma checagem do servidor: um redirect ou um recurso apontando pra
    // dentro é abortado. data:/blob: são da própria página e não saem pra rede.
    await page.setRequestInterception(true);
    // O DNS de cada host é conferido uma vez por render (navegação e recurso), não a cada requisição.
    const hosts = new Map<string, Promise<void>>();
    page.on("request", async (req) => {
      const target = req.url();
      if (/^(data|blob):/.test(target)) return req.continue();
      try {
        const next = publicUrl(target);
        if (!hosts.has(next.hostname)) hosts.set(next.hostname, resolvesPublic(next));
        await hosts.get(next.hostname);
        await req.continue();
      } catch {
        await req.abort().catch(() => {});
      }
    });
    await page.goto(url, { waitUntil: "networkidle2", timeout: 20_000 });
    await new Promise((r) => setTimeout(r, 1200));
    return (await page.screenshot({ type: "jpeg", quality: 80 })) as Uint8Array;
  } finally {
    await session.close();
  }
}

async function borrow(url: string) {
  const q = new URLSearchParams({ url, screenshot: "true", meta: "false", "viewport.width": `${WIDTH}`, "viewport.height": `${HEIGHT}` });
  const res = await fetch(`https://api.microlink.io/?${q}`, { signal: AbortSignal.timeout(15_000) });
  const body = (await res.json()) as { data?: { screenshot?: { url?: string } } };
  const image = body.data?.screenshot?.url;
  if (!image) throw new Error("no screenshot");
  return new Uint8Array(await (await fetch(image)).arrayBuffer());
}

export async function capture(env: Env, url: string) {
  if (!env.FILES) return null;
  // Nem o navegador headless nem o microlink abrem endereço interno (nem um nome que resolve pra dentro).
  await resolvesPublic(publicUrl(url));
  const bytes = await (env.BROWSER ? render(env.BROWSER, url) : Promise.reject(new Error("no browser")))
    .catch(() => borrow(url))
    .catch(() => null);
  if (!bytes?.byteLength) return null;
  const key = `shots/${(await sha256(url)).slice(0, 24)}.jpg`;
  await env.FILES.put(key, bytes, { httpMetadata: { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" } });
  return `/api/uploads/${key}?v=${Date.now().toString(36)}`;
}
