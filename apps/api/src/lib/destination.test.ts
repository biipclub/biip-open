import { afterEach, describe, expect, it, vi } from "vitest";
import { publicFetch, publicUrl, resolvesPublic } from "./destination";

afterEach(() => vi.unstubAllGlobals());

describe("destino que o servidor abre", () => {
  it("aceita site público", () => {
    expect(publicUrl("https://biip.club/x").hostname).toBe("biip.club");
    expect(publicUrl("http://8.8.8.8/").hostname).toBe("8.8.8.8");
  });

  it("recusa endereço interno em qualquer forma", () => {
    for (const raw of [
      "http://localhost/",
      "http://localhost./",
      "http://127.0.0.1/",
      "http://0x7f000001/",
      "http://2130706433/",
      "http://[::1]/",
      "http://[::ffff:127.0.0.1]/",
      "http://[::ffff:a9fe:a9fe]/",
      "http://169.254.169.254/latest/meta-data",
      "http://100.64.0.1/",
      "http://10.0.0.1/",
      "http://192.168.0.1/",
      "http://[fd00::1]/",
      "http://metadata.google.internal/",
      "http://intranet/",
      "file:///etc/passwd",
      "gopher://biip.club/",
      "https://user:pass@biip.club/",
    ])
      expect(() => publicUrl(raw), raw).toThrow();
  });

  /** DNS-over-HTTPS de mentira: cada nome resolve pro IP da tabela; o resto da rede responde `site`. */
  function network(dns: Record<string, string>, site: (url: string) => Response) {
    const fetch = vi.fn(async (input: string | URL) => {
      const url = new URL(String(input));
      if (url.hostname === "cloudflare-dns.com") {
        const name = url.searchParams.get("name")!;
        const ip = dns[name];
        const type = url.searchParams.get("type") === "A" ? 1 : 28;
        const fits = ip && (type === 1) === !ip.includes(":");
        return Response.json({ Answer: fits ? [{ type, data: ip }] : [] });
      }
      return site(url.href);
    });
    vi.stubGlobal("fetch", fetch);
    return fetch;
  }

  it("recusa nome público que resolve pra endereço interno", async () => {
    network({ "rebind.golpe.com": "127.0.0.1", "v6.golpe.com": "::1", "ok.biip.club": "104.21.1.1" }, () => new Response("ok"));
    await expect(resolvesPublic(new URL("http://rebind.golpe.com/"))).rejects.toThrow();
    await expect(resolvesPublic(new URL("http://v6.golpe.com/"))).rejects.toThrow();
    await expect(resolvesPublic(new URL("http://sem-dns.golpe.com/"))).rejects.toThrow();
    await expect(resolvesPublic(new URL("https://ok.biip.club/"))).resolves.toBeUndefined();
  });

  it("não segue redirect pra dentro", async () => {
    const fetch = network(
      { "golpe.com": "203.0.113.9" },
      () => new Response(null, { status: 302, headers: { location: "http://169.254.169.254/" } }),
    );
    await expect(publicFetch("https://golpe.com/")).rejects.toThrow();
    expect(fetch.mock.calls.filter(([u]) => !String(u).includes("cloudflare-dns.com"))).toHaveLength(1);
  });

  it("não segue redirect pra um nome que resolve pra dentro", async () => {
    const fetch = network(
      { "golpe.com": "203.0.113.9", "interno.golpe.com": "10.0.0.5" },
      () => new Response(null, { status: 302, headers: { location: "https://interno.golpe.com/admin" } }),
    );
    await expect(publicFetch("https://golpe.com/")).rejects.toThrow();
    expect(fetch.mock.calls.some(([u]) => String(u).startsWith("https://interno.golpe.com"))).toBe(false);
  });
});
