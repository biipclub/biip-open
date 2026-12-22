import { Hono } from "hono";
import type { Ctx, Env } from "../env";
import {
  DONATION_MAX,
  DONATION_MIN,
  hosts,
  SPONSOR_MINUTES,
  sponsorPrice,
  type Donation,
  type DonationCheckout,
  type DonationKind,
  type PublicUser,
  isEmail,
} from "@connect/shared";
import { whoIs } from "../auth/sessions";
import { usersById } from "../lib/rows";
import { id, same, sha256, token } from "../lib/ids";
import { nope, Oops } from "../lib/errors";
import { findRoom, type RoomRow } from "../lib/rooms";
import { pixCustomer, provider, ProviderFailure, type ProviderPayment } from "../lib/abacatepay";
import { putDataUrl } from "./uploads";

interface Row {
  id: string;
  room_id: string;
  kind: DonationKind;
  name: string;
  email: string;
  message: string;
  site: string | null;
  banner: string | null;
  amount: number;
  status: string;
  provider_id: string | null;
  pix_code: string | null;
  pix_image: string | null;
  expires_at: number | null;
  created_at: number;
  paid_at: number | null;
  done: number;
  user_id: string | null;
  minutes: number | null;
  banner_token?: string | null;
}

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const MAX_QUESTION = 280;
const MAX_PROJECT = 60;
const KINDS: DonationKind[] = ["question", "pitch", "sponsor"];
const PER_IP = 12;

function siteOf(v: unknown) {
  const raw = clean(v, 200);
  if (!raw) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname.includes(".")) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

const checkout = (row: Row): DonationCheckout => ({
  id: row.id,
  status: row.status === "PENDING" && row.expires_at && row.expires_at <= Date.now() ? "EXPIRED" : row.status,
  amount: row.amount,
  pixCode: row.pix_code,
  pixImage: row.pix_image,
  expiresAt: row.expires_at,
});

const view = (row: Row, user: PublicUser | null = null): Donation => ({
  id: row.id,
  roomId: row.room_id,
  kind: row.kind,
  name: row.name,
  message: row.message,
  site: row.site,
  banner: row.banner,
  amount: row.amount,
  paidAt: row.paid_at ?? row.created_at,
  done: !!row.done,
  user,
  minutes: row.minutes,
});

async function withUsers(db: D1Database, rows: Row[]) {
  const users = await usersById(
    db,
    rows.flatMap((r) => (r.user_id ? [r.user_id] : [])),
  );
  return rows.map((r) => view(r, (r.user_id && users.get(r.user_id)) || null));
}

/**
 * Leva o Pix pra tela da sala (o Durable Object vira alerta e avisa no chat). No alerta automático o banner
 * fica de fora: é imagem de qualquer um e só vai pra tela quando a moderação manda pelo Call Manager.
 */
async function alertRoom(env: Env, row: Row, announce: boolean) {
  const room = await findRoom(env.DB, row.room_id);
  const meta = { id: room.id, title: room.title, kind: room.kind, hostIds: room.opened_by ? [room.opened_by] : [] };
  await env.ROOMS.get(env.ROOMS.idFromName(room.id)).fetch("https://room/alert", {
    method: "POST",
    body: JSON.stringify({
      donation: { ...(await withUsers(env.DB, [row]))[0], banner: announce ? null : row.banner },
      announce,
      meta,
    }),
  });
}

/** Mesma conferência do Pix do grupo: busca só por id, confere status, valor e de onde veio. */
export async function confirmDonation(env: Env, row: Row) {
  if (!row.provider_id || row.status !== "PENDING") return;
  const rows = await provider<ProviderPayment[]>(env, `/transparents/list?id=${encodeURIComponent(row.provider_id)}&limit=100`);
  const remote = rows.find((r) => r.id === row.provider_id);
  if (!remote || remote.devMode === true) return;
  if (["REFUNDED", "CANCELLED", "EXPIRED", "FAILED", "UNDER_DISPUTE"].includes(remote.status)) {
    await env.DB.prepare("UPDATE donations SET status=? WHERE id=? AND status='PENDING'").bind(remote.status, row.id).run();
    return;
  }
  if (remote.status !== "PAID" || remote.amount !== row.amount) return;
  if (remote.metadata?.donationId != null && remote.metadata.donationId !== row.id) return;
  const paidAt = Date.parse(remote.updatedAt);
  const at = Number.isFinite(paidAt) && paidAt <= Date.now() + 60000 ? paidAt : Date.now();
  const done = await env.DB.prepare("UPDATE donations SET status='PAID', paid_at=? WHERE id=? AND status='PENDING'").bind(at, row.id).run();
  // Só quem virou PAID agora avisa a sala (webhook e polling podem chegar juntos).
  if (done.meta.changes) await alertRoom(env, { ...row, status: "PAID", paid_at: at }, true).catch((e) => console.error("alert", e));
}

export async function reconcileDonations(env: Env, providerIds?: string[]) {
  if (!env.ABACATEPAY_API_KEY) return;
  const rows = providerIds?.length
    ? await env.DB.prepare(`SELECT * FROM donations WHERE provider_id IN (${providerIds.map(() => "?").join(",")})`)
        .bind(...providerIds)
        .all<Row>()
    : await env.DB.prepare("SELECT * FROM donations WHERE status='PENDING' AND expires_at > ? ORDER BY created_at LIMIT 30")
        .bind(Date.now() - 3600000)
        .all<Row>();
  for (const row of rows.results) await confirmDonation(env, row).catch(() => {});
}

function holding(db: D1Database, room: RoomRow) {
  return db
    .prepare(
      "SELECT amount, minutes FROM donations WHERE room_id = ? AND kind = 'sponsor' AND status = 'PAID' AND paid_at >= ? AND paid_at + COALESCE(minutes, 5) * 60000 > ? ORDER BY paid_at DESC LIMIT 1",
    )
    .bind(room.id, room.started_at ?? 0, Date.now())
    .first<{ amount: number; minutes: number | null }>();
}

/** Sem login: quem escaneou o QR da call manda a pergunta ou o pitch e paga no Pix. */
export const publicDonate = new Hono<Ctx>()
  .get("/room/:id", async (c) => {
    const room = await findRoom(c.env.DB, c.req.param("id"));
    return c.json({ id: room.id, title: room.title });
  })
  .post("/checkout", async (c) => {
    const body = await c.req.json<Record<string, unknown>>();
    const kind = KINDS.find((k) => k === body.kind);
    if (!kind) throw nope.bad("escolhe pergunta ou pitch");
    const room = await findRoom(c.env.DB, clean(body.room, 80) || "principal");
    const name = clean(body.name, 80);
    const email = clean(body.email, 160).toLowerCase();
    const whatsapp = clean(body.whatsapp, 40);
    const message = clean(body.message, kind === "sponsor" ? MAX_PROJECT : MAX_QUESTION);
    const amount = Math.round(Number(body.amount));
    if (name.length < 2) throw nope.bad("como é seu nome?");
    if (!isEmail(email)) throw nope.bad("confere seu email");
    if (!Number.isFinite(amount) || amount < DONATION_MIN[kind])
      throw nope.bad(
        kind === "sponsor"
          ? "o slot de sponsor é a partir de R$ 15"
          : kind === "pitch"
            ? "o pitch é a partir de R$ 10"
            : "a pergunta é a partir de R$ 5",
      );
    if (amount > DONATION_MAX) throw nope.bad("valor alto demais pra um Pix por aqui");
    if (kind === "question" && message.length < 3) throw nope.bad("qual é a sua pergunta?");
    if (kind === "sponsor" && message.length < 2) throw nope.bad("qual é o nome do projeto?");
    const site = kind === "question" ? null : siteOf(body.site);
    if (site === undefined) throw nope.bad("confere o link do seu site");
    if (kind !== "question" && !site) throw nope.bad("manda o link do seu site");
    const minutes = kind === "sponsor" ? SPONSOR_MINUTES.find((m) => m === Number(body.minutes)) : null;
    if (kind === "sponsor") {
      if (!minutes) throw nope.bad("escolhe quanto tempo o slot fica");
      if (!room.live || !room.started_at) throw nope.bad("o slot de sponsor só abre com a call no ar");
      const price = sponsorPrice(minutes, await holding(c.env.DB, room));
      if (amount < price)
        throw new Oops(409, `o slot agora sai por ${(price / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`);
    }
    const customer = pixCustomer({ name, email, cellphone: whatsapp, taxId: body.taxId });
    const attempts = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM donations WHERE email = ? AND created_at > ?")
      .bind(email, Date.now() - 3600000)
      .first<{ n: number }>();
    if ((attempts?.n ?? 0) >= 6) throw new Oops(429, "muitas tentativas. tenta de novo mais tarde");
    const ip = c.req.header("cf-connecting-ip") ?? "local";
    const fromIp = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM donations WHERE ip = ? AND created_at > ?")
      .bind(ip, Date.now() - 3600000)
      .first<{ n: number }>();
    if ((fromIp?.n ?? 0) >= PER_IP) throw new Oops(429, "muitas tentativas daqui. tenta de novo mais tarde");
    // Nada vai pro bucket antes do Pix cair: o pitch recebe um token pra subir o banner depois de pago.
    const bannerToken = kind === "pitch" ? token() : null;
    const donationId = id("don");
    const session = await whoIs(c).catch(() => null);
    await c.env.DB.prepare(
      "INSERT INTO donations (id,room_id,kind,name,email,message,site,banner,amount,created_at,user_id,minutes,ip,banner_token) VALUES (?,?,?,?,?,?,?,NULL,?,?,?,?,?,?)",
    )
      .bind(
        donationId,
        room.id,
        kind,
        name,
        email,
        message,
        site,
        amount,
        Date.now(),
        session?.user.id ?? null,
        minutes ?? null,
        ip,
        bannerToken ? await sha256(bannerToken) : null,
      )
      .run();
    let remote: ProviderPayment;
    try {
      remote = await provider<ProviderPayment>(c.env, "/transparents/create", {
        method: "PIX",
        data: {
          amount,
          description: {
            question: "biip club - pergunta na call",
            pitch: "biip club - pitch na call",
            sponsor: "biip club - sponsor da call",
          }[kind],
          expiresIn: 1800,
          customer,
          metadata: { donationId },
        },
      });
    } catch (error) {
      if (error instanceof ProviderFailure && error.definitive)
        await c.env.DB.prepare("UPDATE donations SET status='FAILED' WHERE id=? AND status='CREATING'").bind(donationId).run();
      throw error;
    }
    if (remote.devMode !== false) {
      await c.env.DB.prepare("UPDATE donations SET status='FAILED' WHERE id=? AND status='CREATING'").bind(donationId).run();
      throw new Oops(503, "o pagamento está em modo de teste");
    }
    if (!remote.id || remote.amount !== amount || !remote.brCode || !remote.brCodeBase64)
      throw new Oops(502, "não deu pra preparar o Pix agora");
    const expires = Date.parse(remote.expiresAt ?? "");
    await c.env.DB.prepare("UPDATE donations SET status='PENDING',provider_id=?,pix_code=?,pix_image=?,expires_at=? WHERE id=?")
      .bind(remote.id, remote.brCode, remote.brCodeBase64, Number.isFinite(expires) ? expires : null, donationId)
      .run();
    const row = await c.env.DB.prepare("SELECT * FROM donations WHERE id=?").bind(donationId).first<Row>();
    return c.json<DonationCheckout>({ ...checkout(row!), ...(bannerToken ? { bannerToken } : {}) });
  })
  /** Banner do pitch: só depois do Pix pago, com o token do checkout, uma vez, até uma hora depois do pagamento. */
  .post("/checkout/:id/banner", async (c) => {
    const body = await c.req.json<{ token?: unknown; banner?: unknown }>();
    const row = await c.env.DB.prepare("SELECT * FROM donations WHERE id=?").bind(c.req.param("id")).first<Row>();
    const given = typeof body.token === "string" ? await sha256(body.token) : "";
    if (!row || row.kind !== "pitch" || !row.banner_token || !same(given, row.banner_token))
      throw nope.forbidden("esse banner não é deste Pix");
    if (row.status !== "PAID" || row.banner || !row.paid_at || row.paid_at < Date.now() - 3600000)
      throw nope.bad("o banner sobe uma vez, logo depois do Pix pago");
    if (typeof body.banner !== "string" || !body.banner) throw nope.bad("manda a imagem do banner");
    const banner = await putDataUrl(c.env, "donations", body.banner);
    const saved = await c.env.DB.prepare(
      "UPDATE donations SET banner=?, banner_token=NULL WHERE id=? AND banner IS NULL AND banner_token IS NOT NULL",
    )
      .bind(banner, row.id)
      .run();
    if (!saved.meta.changes) {
      await c.env.FILES?.delete(banner.replace(/^\/api\/uploads\//, "")).catch(() => {});
      throw nope.taken("o banner deste Pix já foi enviado");
    }
    return c.body(null, 204);
  })
  .get("/checkout/:id", async (c) => {
    const row = await c.env.DB.prepare("SELECT * FROM donations WHERE id=?").bind(c.req.param("id")).first<Row>();
    if (!row) throw nope.gone("pagamento não encontrado");
    await confirmDonation(c.env, row).catch(() => {});
    const fresh = await c.env.DB.prepare("SELECT * FROM donations WHERE id=?").bind(row.id).first<Row>();
    return c.json(checkout(fresh!));
  });

async function hostRoom(c: { env: Env; get: (k: "me") => Parameters<typeof hosts>[0] }, roomId: string): Promise<RoomRow> {
  const room = await findRoom(c.env.DB, roomId);
  if (!hosts(c.get("me"), { hostIds: room.opened_by ? [room.opened_by] : [] })) throw nope.forbidden("isso é da moderação da sala");
  return room;
}

/** Call Manager: a moderação vê os Pix da sala, manda de novo pra tela e marca como respondido. */
export const roomDonations = new Hono<Ctx>()
  .get("/:id/donations", async (c) => {
    const room = await hostRoom(c, c.req.param("id"));
    const { results } = await c.env.DB.prepare(
      "SELECT * FROM donations WHERE room_id = ? AND status = 'PAID' AND paid_at > ? ORDER BY paid_at DESC LIMIT 100",
    )
      .bind(room.id, Date.now() - 7 * 86_400_000)
      .all<Row>();
    return c.json(await withUsers(c.env.DB, results));
  })
  .post("/:id/donations/:donation/show", async (c) => {
    const room = await hostRoom(c, c.req.param("id"));
    const row = await c.env.DB.prepare("SELECT * FROM donations WHERE id = ? AND room_id = ? AND status = 'PAID'")
      .bind(c.req.param("donation"), room.id)
      .first<Row>();
    if (!row) throw nope.gone("esse Pix não é desta sala");
    await alertRoom(c.env, row, false);
    return c.body(null, 204);
  })
  .post("/:id/donations/:donation/done", async (c) => {
    const room = await hostRoom(c, c.req.param("id"));
    const { done } = await c.req.json<{ done?: boolean }>();
    await c.env.DB.prepare("UPDATE donations SET done = ? WHERE id = ? AND room_id = ?")
      .bind(done ? 1 : 0, c.req.param("donation"), room.id)
      .run();
    return c.body(null, 204);
  });
