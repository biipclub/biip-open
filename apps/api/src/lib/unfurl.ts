import type { LinkPreview, Project } from "@connect/shared";
import type { Env } from "../env";
import { nope } from "./errors";
import { parse } from "./rows";
import { capture } from "./shot";
import { publicFetch, publicUrl } from "./destination";

const DAY = 86_400_000;
const WEEK = 7 * DAY;
const AGENT = "Mozilla/5.0 (compatible; biip-connect/1.0; +https://biip.club)";

async function readTags(url: string) {
  const res = await publicFetch(url, {
    headers: { "user-agent": AGENT, accept: "text/html" },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) throw nope.bad("esse link não abre");
  const tags: Record<string, string> = {};
  let title = "";
  await new HTMLRewriter()
    .on("meta", {
      element(el) {
        const key = (el.getAttribute("property") ?? el.getAttribute("name") ?? "").toLowerCase();
        const value = el.getAttribute("content");
        if (key && value && !(key in tags)) tags[key] = value;
      },
    })
    .on("title", {
      text(t) {
        title += t.text;
      },
    })
    .on("link[rel~=icon]", {
      element(el) {
        tags.icon ??= el.getAttribute("href") ?? "";
      },
    })
    .transform(res)
    .arrayBuffer();
  return { tags, title: title.trim(), final: res.url || url };
}

const wide = (tags: Record<string, string>) => {
  const w = Number(tags["og:image:width"]);
  const h = Number(tags["og:image:height"]);
  return w > 0 && h > 0 && w / h >= 1.3;
};

const ours = (preview: LinkPreview | null) => !!preview?.shot?.startsWith("/api/uploads/");

export async function unfurl(env: Env, raw: string, fresh = false): Promise<LinkPreview> {
  const url = publicUrl(raw);

  const cached = fresh
    ? null
    : await env.DB.prepare("SELECT data, fetched_at FROM previews WHERE url = ?")
        .bind(url.href)
        .first<{ data: string; fetched_at: number }>();
  if (cached) {
    const hit = parse<LinkPreview | null>(cached.data, null);
    const age = Date.now() - cached.fetched_at;
    if (hit && age < (ours(hit) ? WEEK : DAY)) return hit;
  }

  const [{ tags, title, final }, shot] = await Promise.all([readTags(url.href), capture(env, url.href)]);
  const abs = (v?: string) => {
    if (!v) return null;
    try {
      return new URL(v, final).href;
    } catch {
      return null;
    }
  };
  const preview: LinkPreview = {
    url: url.href,
    title: (tags["og:title"] ?? tags["twitter:title"] ?? title).slice(0, 200),
    description: (tags["og:description"] ?? tags.description ?? tags["twitter:description"] ?? "").slice(0, 400),
    image: wide(tags) ? abs(tags["og:image"]) : null,
    shot,
    favicon: abs(tags.icon) ?? new URL("/favicon.ico", final).href,
    color: tags["theme-color"] ?? null,
  };
  const data = JSON.stringify(preview);
  await env.DB.batch([
    env.DB.prepare("INSERT OR REPLACE INTO previews (url, data, fetched_at) VALUES (?, ?, ?)").bind(url.href, data, Date.now()),
    ...(preview.shot ? [env.DB.prepare("UPDATE projects SET preview = ? WHERE url = ?").bind(data, url.href)] : []),
  ]);
  return preview;
}

export async function heal(env: Env, projects: Project[]) {
  for (const p of projects.filter((p) => !ours(p.preview)).slice(0, 2)) {
    const tried = await env.DB.prepare("SELECT 1 FROM previews WHERE url = ? AND fetched_at > ?")
      .bind(p.url, Date.now() - DAY)
      .first();
    if (!tried) await unfurl(env, p.url, true).catch(() => null);
  }
}

export const unfurlOrNull = (env: Env, url: string) => unfurl(env, url).catch(() => null);
