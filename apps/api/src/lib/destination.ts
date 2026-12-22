import { nope } from "./errors";

/**
 * Destino que o servidor pode abrir a pedido de um usuário: só http(s) público. O host é lido pelo parser de URL
 * (que já normaliza hex, decimal e afins pra 1.2.3.4), nunca por regex sobre o texto.
 */
const MAX_HOPS = 5;

function privateV4(host: string) {
  const parts = host.split(".");
  if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p))) return false;
  const [a, b] = parts.map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function privateV6(host: string) {
  const ip = host.slice(1, -1).toLowerCase();
  // IPv4 dentro do IPv6 (::ffff:7f00:1, ::127.0.0.1, 64:ff9b::…): confere o v4 que está ali.
  const tail = ip.split(":").slice(-2);
  const mapped = /^(::ffff:|::|64:ff9b::)/.test(ip);
  if (mapped && tail.length === 2 && tail.every((h) => /^[0-9a-f]{1,4}$/.test(h))) {
    const [hi, lo] = tail.map((h) => parseInt(h, 16));
    if (privateV4(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`)) return true;
  }
  return ip === "::" || ip === "::1" || mapped || /^(fc|fd|fe[89ab])/.test(ip);
}

/** Recusa (400) o que não é um site público: esquema estranho, credencial na URL, IP interno, nome local. */
export function publicUrl(raw: string | URL) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw nope.bad("esse link não abre");
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  const local =
    !host.includes(".") ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".lan");
  if (
    !/^https?:$/.test(url.protocol) ||
    url.username ||
    url.password ||
    local ||
    privateV4(host) ||
    (host.startsWith("[") && privateV6(host))
  )
    throw nope.bad("esse link não dá pra abrir daqui");
  return url;
}

const DOH = "https://cloudflare-dns.com/dns-query";
const ipv4 = (host: string) => /^\d{1,3}(\.\d{1,3}){3}$/.test(host);

/**
 * O nome também precisa apontar pra fora: um domínio público pode resolver pra 127.0.0.1 ou 10.x. Resolve A e AAAA
 * por DNS-over-HTTPS e recusa se qualquer resposta for interna. Se o DNS não responder, recusa (fecha por padrão).
 */
export async function resolvesPublic(url: URL) {
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (ipv4(host) || host.startsWith("[")) return;
  const answers = await Promise.all(
    ["A", "AAAA"].map(async (type) => {
      const res = await fetch(`${DOH}?name=${encodeURIComponent(host)}&type=${type}`, {
        headers: { accept: "application/dns-json" },
        signal: AbortSignal.timeout(3000),
      }).catch(() => null);
      if (!res?.ok) throw nope.bad("esse link não dá pra abrir daqui");
      const body = (await res.json().catch(() => null)) as { Answer?: { type: number; data: string }[] } | null;
      return (body?.Answer ?? []).filter((a) => a.type === 1 || a.type === 28).map((a) => a.data);
    }),
  );
  const ips = answers.flat();
  if (!ips.length || ips.some((ip) => (ip.includes(":") ? privateV6(`[${ip}]`) : privateV4(ip))))
    throw nope.bad("esse link não dá pra abrir daqui");
}

/** fetch que segue redirect na mão, checando cada destino de novo (host e DNS): um site público não manda a gente pra dentro. */
export async function publicFetch(raw: string, init: RequestInit = {}) {
  let url = publicUrl(raw);
  for (let hop = 0; hop <= MAX_HOPS; hop++) {
    await resolvesPublic(url);
    const res = await fetch(url, { ...init, redirect: "manual" });
    const to = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
    if (!to) return res;
    url = publicUrl(new URL(to, url));
  }
  throw nope.bad("esse link redireciona demais");
}
