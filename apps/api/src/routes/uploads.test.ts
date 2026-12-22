import { describe, expect, it } from "vitest";
import type { Env } from "../env";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { chargeUpload, isPublicKey, putDataUrl, sniffs, uploads } from "./uploads";

describe("rota pública de arquivos", () => {
  it("serve as imagens e o áudio públicos", () => {
    for (const key of [
      "avatars/img_1a2b.webp",
      "blog/img_x.png",
      "donations/img_y.jpg",
      "course/img_z.gif",
      "shots/0a1b2c.jpg",
      "music/mus_q.mp3",
    ])
      expect(isPublicKey(key)).toBe(true);
  });

  it("não entrega gravação nem vídeo de aula", () => {
    for (const key of [
      "tapes/rec_abc.webm",
      "course/les_1/vid_2.mp4",
      "course/les_1/vid_2.webm",
      "tapes%2Frec_abc.webm",
      "../tapes/rec_abc.webm",
      "blog/../tapes/rec.webm",
    ])
      expect(isPublicKey(key)).toBe(false);
  });

  it("aceita só os bytes do formato declarado", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]).buffer;
    const html = new TextEncoder().encode("<html><script>alert(1)</script>").buffer as ArrayBuffer;
    expect(sniffs(png, "png")).toBe(true);
    expect(sniffs(html, "png")).toBe(false);
    expect(sniffs(png, "jpg")).toBe(false);
    expect(sniffs(new TextEncoder().encode("ID3\x04rest").buffer as ArrayBuffer, "mp3")).toBe(true);
  });

  it("recusa HTML disfarçado de imagem antes de gravar", async () => {
    let stored = false;
    const FILES = { put: async () => (stored = true) } as unknown as R2Bucket;
    const fake = `data:image/png;base64,${btoa("<svg onload=alert(1)>")}`;
    await expect(putDataUrl({ FILES } as unknown as Env, "avatars", fake)).rejects.toThrow();
    expect(stored).toBe(false);
  });

  it("serve com nosniff", async () => {
    const FILES = { get: async () => ({ body: "x", httpEtag: '"e"', writeHttpMetadata: () => {} }) } as unknown as R2Bucket;
    const res = await uploads.request("/api/uploads/avatars/img_a.png", {}, { FILES } as unknown as Env);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("responde 404 sem nem abrir o bucket", async () => {
    let opened = false;
    const FILES = { get: async () => ((opened = true), null) } as unknown as R2Bucket;
    const res = await uploads.request("/api/uploads/tapes/rec_abc.webm", {}, { FILES } as unknown as Env);
    expect(res.status).toBe(404);
    expect(opened).toBe(false);
  });
});

describe("cota de upload com login", () => {
  // O schema real: as migrations rodam num SQLite em memória com a mesma interface do D1.
  function env() {
    const dir = fileURLToPath(new URL("../../migrations/", import.meta.url).href);
    const db = new DatabaseSync(":memory:");
    for (const f of readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .sort())
      db.exec(readFileSync(`${dir}${f}`, "utf8"));
    const statement = (sql: string, args: unknown[] = []) => ({
      bind: (...v: unknown[]) => statement(sql, v),
      first: async () => (db.prepare(sql).get(...(args as never[])) as unknown) ?? null,
    });
    return { DB: { prepare: (sql: string) => statement(sql) } } as unknown as Env;
  }

  it("para no 31º envio da hora", async () => {
    const e = env();
    for (let i = 0; i < 30; i++) await chargeUpload(e, "u_1", 1000);
    await expect(chargeUpload(e, "u_1", 1000)).rejects.toThrow();
    await expect(chargeUpload(e, "u_2", 1000)).resolves.toBeUndefined();
  });

  it("para quando o dia passa de 200 MB", async () => {
    const e = env();
    await chargeUpload(e, "u_1", 150 * 1024 * 1024);
    await expect(chargeUpload(e, "u_1", 60 * 1024 * 1024)).rejects.toThrow();
  });
});
