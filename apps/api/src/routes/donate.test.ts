import { afterEach, describe, expect, it, vi } from "vitest";
import type { Env } from "../env";
import { confirmDonation, publicDonate } from "./donate";

const now = Date.now() - 1000;
const row: Parameters<typeof confirmDonation>[1] = {
  id: "don_1",
  room_id: "principal",
  kind: "question",
  name: "Paula",
  email: "paula@example.com",
  message: "como validar a ideia?",
  site: null,
  banner: null,
  amount: 500,
  status: "PENDING",
  provider_id: "pix_1",
  pix_code: "code",
  pix_image: "data:image/png;base64,abc",
  expires_at: now + 1800000,
  created_at: now,
  paid_at: null,
  done: 0,
  user_id: null,
  minutes: null,
};
const remote = (status: string, extra: Record<string, unknown> = {}) => ({
  id: "pix_1",
  status,
  amount: 500,
  devMode: false,
  updatedAt: new Date(now).toISOString(),
  metadata: { donationId: "don_1" },
  ...extra,
});

function setup(changes = 1) {
  const writes: { sql: string; args: unknown[] }[] = [];
  const DB = {
    prepare(sql: string) {
      let args: unknown[] = [];
      return {
        bind(...values: unknown[]) {
          args = values;
          return this;
        },
        async first() {
          if (sql.includes("FROM rooms")) return { id: "principal", title: "sala principal", kind: "principal", opened_by: null };
          return { n: 0 };
        },
        async run() {
          writes.push({ sql, args });
          return { meta: { changes } };
        },
      };
    },
  } as unknown as D1Database;
  const alerts: unknown[] = [];
  const ROOMS = {
    idFromName: (name: string) => name,
    get: () => ({
      fetch: async (url: string, init: RequestInit) => {
        alerts.push({ url, body: JSON.parse(String(init.body)) });
        return new Response(null, { status: 204 });
      },
    }),
  } as unknown as DurableObjectNamespace;
  const env = { DB, ROOMS, ABACATEPAY_API_KEY: "key" } as unknown as Env;
  return { env, writes, alerts };
}

const provider = (data: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ data, error: null })),
  );

afterEach(() => vi.unstubAllGlobals());

describe("confirmação do Pix da call", () => {
  it("Pix pago vira alerta na sala uma vez só", async () => {
    provider([remote("PAID")]);
    const first = setup(1);
    await confirmDonation(first.env, row);
    expect(first.writes.some((w) => w.sql.includes("status='PAID'"))).toBe(true);
    expect(first.alerts).toHaveLength(1);
    expect(first.alerts[0]).toMatchObject({
      url: "https://room/alert",
      body: { announce: true, donation: { id: "don_1", kind: "question", amount: 500, message: "como validar a ideia?" } },
    });
    // Webhook e polling ao mesmo tempo: quem não mudou a linha (changes = 0) não avisa de novo.
    const second = setup(0);
    await confirmDonation(second.env, row);
    expect(second.alerts).toHaveLength(0);
  });

  it("o alerta automático do pitch não leva o banner (só a moderação manda pra tela)", async () => {
    provider([remote("PAID", { amount: 1000 })]);
    const { env, alerts } = setup();
    await confirmDonation(env, {
      ...row,
      kind: "pitch",
      amount: 1000,
      message: "",
      site: "https://meusite.com/",
      banner: "/api/uploads/donations/x.webp",
    });
    expect(alerts[0]).toMatchObject({ body: { donation: { kind: "pitch", site: "https://meusite.com/", banner: null } } });
  });

  it("não alerta com valor diferente, devMode ou Pix de outra doação", async () => {
    for (const bad of [
      remote("PAID", { amount: 100 }),
      remote("PAID", { devMode: true }),
      remote("PAID", { metadata: { donationId: "outra" } }),
    ]) {
      provider([bad]);
      const { env, alerts, writes } = setup();
      await confirmDonation(env, row);
      expect(alerts).toHaveLength(0);
      expect(writes).toHaveLength(0);
    }
  });

  it("Pix expirado só muda o status", async () => {
    provider([remote("EXPIRED")]);
    const { env, alerts, writes } = setup();
    await confirmDonation(env, row);
    expect(alerts).toHaveLength(0);
    expect(writes[0].args).toEqual(["EXPIRED", "don_1"]);
  });
});

describe("checkout do /donate", () => {
  const base = {
    room: "principal",
    name: "Paula",
    email: "paula@example.com",
    whatsapp: "11999999999",
    taxId: "529.982.247-25",
  };
  const post = (body: Record<string, unknown>, env: Env) =>
    publicDonate.request(
      "http://localhost/checkout",
      { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) },
      env,
    );

  it("cobra o mínimo de cada tipo e exige pergunta ou site", async () => {
    const { env } = setup();
    const cases: [Record<string, unknown>, string][] = [
      [{ kind: "question", amount: 499, message: "oi tudo bem?" }, "a partir de R$ 5"],
      [{ kind: "pitch", amount: 999, site: "meusite.com" }, "a partir de R$ 10"],
      [{ kind: "question", amount: 500, message: "" }, "pergunta"],
      [{ kind: "pitch", amount: 1000, site: "" }, "site"],
      [{ kind: "pitch", amount: 1000, site: "javascript:alert(1)" }, "link"],
    ];
    for (const [extra, said] of cases) {
      const res = await post({ ...base, ...extra }, env);
      expect(res.status).toBe(400);
      expect(await res.text()).toContain(said);
    }
  });

  it("manda o customer e o id da doação pro Pix", async () => {
    const { env } = setup();
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes("/transparents/create"))
        return Response.json({
          data: {
            ...remote("PENDING"),
            brCode: "code",
            brCodeBase64: "data:image/png;base64,abc",
            expiresAt: new Date(Date.now() + 1800000).toISOString(),
            sent: JSON.parse(String(init?.body)),
          },
          error: null,
        });
      return Response.json({ data: [], error: null });
    });
    vi.stubGlobal("fetch", fetch);
    await post({ ...base, kind: "question", amount: 500, message: "como validar a ideia?" }, env);
    const sent = JSON.parse(String(fetch.mock.calls.find(([u]) => u.includes("/transparents/create"))![1]!.body)).data;
    expect(sent.amount).toBe(500);
    expect(sent.customer).toMatchObject({ name: "Paula", email: "paula@example.com", taxId: "52998224725" });
    expect(sent.metadata.donationId).toMatch(/^don_/);
  });
});

describe("banner do pitch", () => {
  const PNG = `data:image/png;base64,${btoa(String.fromCharCode(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0))}`;

  async function bannerEnv(over: Partial<Parameters<typeof confirmDonation>[1]> & { banner_token?: string | null } = {}) {
    const { sha256 } = await import("../lib/ids");
    const donation = { ...row, kind: "pitch", status: "PAID", paid_at: Date.now() - 1000, banner_token: await sha256("tok"), ...over };
    const stored: string[] = [];
    const DB = {
      prepare(sql: string) {
        return {
          bind() {
            return this;
          },
          first: async () => (sql.includes("FROM donations") ? donation : null),
          run: async () => {
            if (sql.startsWith("UPDATE donations SET banner")) donation.banner = "set";
            return { meta: { changes: 1 } };
          },
        };
      },
    } as unknown as D1Database;
    const FILES = { put: async (k: string) => void stored.push(k), delete: async () => {} } as unknown as R2Bucket;
    return { env: { DB, FILES } as unknown as Env, stored };
  }
  const send = (env: Env, body: unknown) =>
    publicDonate.request(
      "/checkout/don_1/banner",
      { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) },
      env,
    );

  it("sobe depois do Pix pago, com o token do checkout", async () => {
    const { env, stored } = await bannerEnv();
    expect((await send(env, { token: "tok", banner: PNG })).status).toBe(204);
    expect(stored).toHaveLength(1);
  });

  it("não grava nada antes do pagamento, sem token ou duas vezes", async () => {
    for (const [over, token] of [
      [{ status: "PENDING", paid_at: null }, "tok"],
      [{}, "outro"],
      [{ banner: "/api/uploads/donations/x.png" }, "tok"],
      [{ kind: "question" }, "tok"],
      [{ paid_at: Date.now() - 2 * 3600000 }, "tok"],
    ] as const) {
      const { env, stored } = await bannerEnv(over as never);
      expect((await send(env, { token, banner: PNG })).status).toBeGreaterThanOrEqual(400);
      expect(stored).toHaveLength(0);
    }
  });
});
