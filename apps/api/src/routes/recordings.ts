import { Hono } from "hono";
import {
  sketchRecap,
  watches,
  weekEnd,
  type Chapter,
  type EventKind,
  type PublicUser,
  type Recap,
  type Recording,
  type TranscriptLine,
} from "@connect/shared";
import type { Ctx, Env } from "../env";
import { full, ownerOnly, paidSubscriber } from "../auth/sessions";
import { id } from "../lib/ids";
import { bucket, nope } from "../lib/errors";
import { int, pick, text } from "../lib/validate";
import { iso, parse } from "../lib/rows";
import { tell } from "../lib/notify";

const KINDS = ["tersaas", "pitch", "board", "convidado", "livre", "cowork", "principal"] as const;
const LINES = 1_200_000;

interface RecRow {
  id: string;
  room_id: string;
  event_id: string | null;
  title: string;
  kind: string;
  started_at: number;
  duration: number;
  video_key: string | null;
  expires_at: number;
  chapters: string;
  people: string;
  transcript: string;
  recap: string | null;
  by_id: string | null;
  upload_id: string | null;
  parts: string;
}

/** O que a lista mostra. A transcrição pesa até 1 MB por gravação e fica só na página de cada uma. */
type Listed = Omit<RecRow, "transcript" | "parts" | "upload_id" | "recap"> & { recap: unknown };

const toRecording = (r: Listed): Recording => ({
  id: r.id,
  roomId: r.room_id,
  eventId: r.event_id,
  title: r.title,
  kind: r.kind as EventKind,
  startedAt: iso(r.started_at),
  duration: r.duration,
  videoUrl: r.video_key ? `/api/recordings/${r.id}/video` : null,
  poster: null,
  expiresAt: iso(r.expires_at),
  chapters: parse<Chapter[]>(r.chapters, []),
  people: parse<PublicUser[]>(r.people, []),
  recapReady: !!r.recap,
  byId: r.by_id,
  playable: !!r.video_key,
});

/** A vitrine pública: dá pra ver o que foi gravado, mas vídeo e capítulos ficam pra quem assina. */
export const publicRecordings = new Hono<Ctx>().get("/", async (c) =>
  c.json((await loadRecordings(c.env.DB)).map((r) => ({ ...r, videoUrl: null, chapters: [] }))),
);

export async function loadRecordings(db: D1Database, where = "", ...binds: unknown[]) {
  const { results } = await db
    .prepare(
      `SELECT r.id, r.room_id, r.event_id, r.title, r.kind, r.started_at, r.duration, r.video_key, r.expires_at, r.chapters, r.people,
        r.by_id, r.recap IS NOT NULL AS recap
       FROM recordings r WHERE r.upload_id IS NULL ${where} ORDER BY r.started_at DESC LIMIT 200`,
    )
    .bind(...binds)
    .all<Listed>();
  return results.map((r) => toRecording(r));
}

async function one(db: D1Database, recId: string) {
  const row = await db.prepare("SELECT * FROM recordings WHERE id = ?").bind(recId).first<RecRow>();
  if (!row) throw nope.gone("gravação não encontrada");
  return row;
}

const capped = (v: unknown, max: number) => {
  const json = JSON.stringify(Array.isArray(v) ? v : []);
  if (json.length > max) throw nope.bad("isso ficou grande demais");
  return json;
};

const trimmed = (v: unknown, max: number) => {
  const lines = Array.isArray(v) ? [...v] : [];
  let json = JSON.stringify(lines);
  while (json.length > max && lines.length) {
    lines.splice(0, Math.ceil(lines.length / 10));
    json = JSON.stringify(lines);
  }
  return json;
};

export async function seal(
  env: Env,
  row: RecRow,
  meta: { duration?: number; chapters?: string; people?: string; transcript?: string } = {},
) {
  const key = `tapes/${row.id}.webm`;
  const parts = parse<R2UploadedPart[]>(row.parts, []).sort((a, b) => a.partNumber - b.partNumber);
  if (!parts.length || !row.upload_id) throw nope.bad("a gravação chegou vazia");
  await bucket(env).resumeMultipartUpload(key, row.upload_id).complete(parts);
  const done: RecRow = {
    ...row,
    video_key: key,
    upload_id: null,
    duration: Math.max(row.duration, meta.duration ?? 0),
    chapters: meta.chapters ?? row.chapters,
    people: meta.people ?? row.people,
    transcript: meta.transcript ?? row.transcript,
  };
  await env.DB.prepare("UPDATE recordings SET video_key = ?, upload_id = NULL, duration = ? WHERE id = ?")
    .bind(key, done.duration, row.id)
    .run();
  const recording = toRecording(done);
  const recap = sketchRecap(recording, parse<TranscriptLine[]>(done.transcript, []));
  await env.DB.prepare("UPDATE recordings SET chapters = ?, people = ?, transcript = ?, recap = ? WHERE id = ?")
    .bind(done.chapters, done.people, done.transcript, recap ? JSON.stringify(recap) : null, row.id)
    .run()
    .catch((e) => console.error("[recordings] meta", row.id, e));
  await tell(
    env.DB,
    recording.people.map((p) => p.id),
    {
      kind: "recording-ready",
      title: `a gravação de ${recording.title} saiu`,
      body: "fica até domingo, 23:59. o resumo fica pra sempre.",
      href: `/gravacoes/${row.id}`,
      fromId: row.by_id,
    },
  ).catch(() => {});
  return { ...recording, recapReady: !!recap };
}

export const recordings = new Hono<Ctx>()
  .get("/", async (c) => {
    const list = await loadRecordings(c.env.DB);
    return c.json(watches(c.get("me")) ? list : list.map((r) => ({ ...r, videoUrl: null, chapters: [] })));
  })

  .get("/:id", paidSubscriber, async (c) => {
    const row = await one(c.env.DB, c.req.param("id"));
    return c.json({
      recording: toRecording(row),
      transcript: parse<TranscriptLine[]>(row.transcript, []),
      recap: parse<Recap | null>(row.recap, null),
    });
  })

  .post("/", full, async (c) => {
    const me = c.get("me");
    const body = await c.req.json<Record<string, unknown>>();
    const recId = id("rec");
    const startedAt = Date.parse(String(body.startedAt));
    if (!Number.isFinite(startedAt)) throw nope.bad("quando começou?");
    const upload = await bucket(c.env).createMultipartUpload(`tapes/${recId}.webm`, { httpMetadata: { contentType: "video/webm" } });
    await c.env.DB.prepare(
      "INSERT INTO recordings (id, room_id, event_id, title, kind, started_at, duration, upload_id, expires_at, people, by_id, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)",
    )
      .bind(
        recId,
        text(body.roomId, 40, "sala"),
        typeof body.eventId === "string" ? body.eventId : null,
        text(body.title, 80, "título") || "gravação",
        pick(body.kind ?? "livre", KINDS, "tipo"),
        startedAt,
        upload.uploadId,
        weekEnd(startedAt).getTime(),
        capped(body.people, 100_000),
        me.id,
        Date.now(),
      )
      .run();
    return c.json({ id: recId, uploadId: upload.uploadId }, 201);
  })

  .patch("/:id", full, async (c) => {
    const row = await one(c.env.DB, c.req.param("id"));
    ownerOnly(c.get("me"), row.by_id);
    const { title } = await c.req.json<{ title?: unknown }>();
    const name = text(title, 80, "título") || row.title;
    await c.env.DB.prepare("UPDATE recordings SET title = ? WHERE id = ?").bind(name, row.id).run();
    return c.json(toRecording({ ...row, title: name }));
  })

  .delete("/:id", async (c) => {
    const row = await one(c.env.DB, c.req.param("id"));
    ownerOnly(c.get("me"), row.by_id);
    if (c.env.FILES) {
      if (row.video_key) await c.env.FILES.delete(row.video_key);
      if (row.upload_id)
        await c.env.FILES.resumeMultipartUpload(`tapes/${row.id}.webm`, row.upload_id)
          .abort()
          .catch(() => {});
    }
    await c.env.DB.prepare("DELETE FROM recordings WHERE id = ?").bind(row.id).run();
    return c.body(null, 204);
  })

  .put("/:id/parts/:n", full, async (c) => {
    const row = await one(c.env.DB, c.req.param("id"));
    if (row.by_id !== c.get("me").id || !row.upload_id || row.upload_id !== c.req.query("upload")) throw nope.forbidden();
    const n = int(c.req.param("n"), 1, 10_000, "parte");
    const part = await bucket(c.env)
      .resumeMultipartUpload(`tapes/${row.id}.webm`, row.upload_id)
      .uploadPart(n, await c.req.arrayBuffer());
    const parts = parse<R2UploadedPart[]>(row.parts, []).filter((p) => p.partNumber !== n);
    await c.env.DB.prepare("UPDATE recordings SET parts = ?, duration = MAX(duration, ?) WHERE id = ?")
      .bind(JSON.stringify([...parts, { partNumber: n, etag: part.etag }]), Number(c.req.query("at")) || 0, row.id)
      .run();
    return c.json({ etag: part.etag });
  })

  .post("/:id/complete", full, async (c) => {
    const row = await one(c.env.DB, c.req.param("id"));
    const body = await c.req.json<Record<string, unknown>>();
    if (row.by_id !== c.get("me").id || !row.upload_id || row.upload_id !== body.uploadId) throw nope.forbidden();
    return c.json(
      await seal(c.env, row, {
        duration: int(body.duration, 0, 6 * 3600, "duração"),
        chapters: capped(body.chapters, 50_000),
        people: capped(body.people, 100_000),
        transcript: trimmed(body.transcript, LINES),
      }),
    );
  })

  .get("/:id/video", paidSubscriber, async (c) => {
    const row = await one(c.env.DB, c.req.param("id"));
    if (!row.video_key) throw nope.gone("o vídeo sumiu");
    const range = /^bytes=(\d+)-(\d*)$/.exec(c.req.header("range") ?? "");
    const head = await bucket(c.env).head(row.video_key);
    if (!head) throw nope.gone("o vídeo sumiu");
    const size = head.size;
    const start = range ? Number(range[1]) : 0;
    const end = range && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    const file = await bucket(c.env).get(row.video_key, { range: { offset: start, length: end - start + 1 } });
    if (!file) throw nope.gone("o vídeo sumiu");
    return new Response(file.body, {
      status: range ? 206 : 200,
      headers: {
        "content-type": "video/webm",
        "accept-ranges": "bytes",
        "content-length": String(end - start + 1),
        ...(range ? { "content-range": `bytes ${start}-${end}/${size}` } : {}),
      },
    });
  });
