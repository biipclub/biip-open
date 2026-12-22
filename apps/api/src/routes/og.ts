import { Hono } from "hono";
import type { Context } from "hono";
import type { Ctx, Env } from "../env";

/**
 * OG por rota pro app (SPA). A landing "/" já carrega o OG padrão do index.html;
 * aqui o Worker roda primeiro nas rotas compartilháveis, pega o index.html real
 * do binding ASSETS e troca só as meta tags — o React continua subindo normal pra
 * quem é gente, e o indexador/preview vê um cartão personalizado.
 */

export interface Meta {
  title: string;
  description: string;
  /** Imagem 1200×630 (o cartão grande do X e do WhatsApp). */
  image?: string;
  alt?: string;
  type?: string;
}

const HOME = "/og/home.png";
const LIVE = "/og/call.png";

/** HTMLRewriter escapa texto e atributos sozinho — nada de concatenar HTML cru aqui. */
/** Extra das páginas com conteúdo indexável: vai no <head> (JSON-LD, canonical) e dentro do #root (o React troca ao subir). */
export interface Extra {
  head?: string;
  root?: string;
}

function inject(html: Response, url: string, meta: Meta, origin: string, extra: Extra = {}): Response {
  const image = (meta.image ?? HOME).startsWith("http") ? meta.image! : `${origin}${meta.image ?? HOME}`;
  const type = meta.type ?? "website";
  const alt = meta.alt ?? meta.title;
  const content = (value: string) => ({
    element(e: { setAttribute(name: string, value: string): void }) {
      e.setAttribute("content", value);
    },
  });
  return new HTMLRewriter()
    .on("title", {
      element(e) {
        e.setInnerContent(meta.title);
      },
    })
    .on('meta[name="description"]', content(meta.description))
    .on('meta[property="og:type"]', content(type))
    .on('meta[property="og:title"]', content(meta.title))
    .on('meta[property="og:description"]', content(meta.description))
    .on('meta[property="og:url"]', content(url))
    .on('meta[property="og:image"]', content(image))
    .on('meta[property="og:image:secure_url"]', content(image))
    .on('meta[property="og:image:alt"]', content(alt))
    .on('meta[name="twitter:card"]', content("summary_large_image"))
    .on('meta[name="twitter:image:alt"]', content(alt))
    .on('meta[name="twitter:title"]', content(meta.title))
    .on('meta[name="twitter:description"]', content(meta.description))
    .on('meta[name="twitter:image"]', content(image))
    .on("head", {
      element(e) {
        if (extra.head) e.append(extra.head, { html: true });
      },
    })
    .on("div#root", {
      element(e) {
        if (extra.root) e.setInnerContent(extra.root, { html: true });
      },
    })
    .transform(html);
}

export async function shell(c: Context<Ctx>, meta: Meta, extra?: Extra, status = 200): Promise<Response> {
  const origin = new URL(c.req.url).origin;
  const asset = await c.env.ASSETS.fetch(new Request(`${origin}/index.html`, { headers: { accept: "text/html" } }));
  const transformed = inject(asset, c.req.url, meta, origin, extra);
  const headers = new Headers(transformed.headers);
  headers.delete("etag");
  headers.delete("content-length");
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "public, max-age=120");
  return new Response(transformed.body, { status, headers });
}

const PITCH = "Quem vende online mostra o projeto, tira dúvida e pega feedback ao vivo. Entra com seu email, é de graça.";

const CALL: Meta = {
  title: "Ao vivo na arena do biip.club",
  description: PITCH,
  image: LIVE,
  alt: "A arena do biip.club, ao vivo",
};

/** Só leitura — nada de INSERT (ao contrário do findRoom) pra um hit de preview não criar sala. */
async function roomMeta(env: Env, roomId: string): Promise<Meta> {
  const room = await env.DB.prepare("SELECT title FROM rooms WHERE id = ?").bind(roomId).first<{ title: string }>();
  const title =
    room?.title ??
    (await env.DB.prepare("SELECT title FROM events WHERE room_id = ?").bind(roomId).first<{ title: string }>())?.title ??
    (await env.DB.prepare("SELECT name AS title FROM desks WHERE id = ?").bind(roomId).first<{ title: string }>())?.title;
  if (!title) return CALL;
  return {
    title: `🔴 ${title} · ao vivo no biip.club`,
    description: PITCH,
    image: LIVE,
    alt: `${title}, ao vivo na arena do biip.club`,
  };
}

const call = (c: Context<Ctx>) => roomMeta(c.env, c.req.param("id") ?? "").then((m) => shell(c, m));

export const og = new Hono<Ctx>()
  .get("/entrar", (c) =>
    shell(c, {
      title: "Entrar na arena | biip.club",
      description: "Coloca seu email, recebe um código e entra: eventos ao vivo e gravações, de graça.",
    }),
  )
  .get("/sala/:id", call)
  .get("/sala/:id/mod", call)
  .get("/sala/*", (c) => shell(c, CALL));
