import type { Env } from "./env";
import { reconcileDonations } from "./routes/donate";
import { seal } from "./routes/recordings";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export async function sweep(env: Env) {
  const now = Date.now();

  const tapes = env.FILES ? await sweepTapes(env, env.FILES, now) : { stuck: 0, saved: 0 };

  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now),
    env.DB.prepare("DELETE FROM previews WHERE fetched_at < ?").bind(now - 30 * DAY),
    env.DB.prepare("UPDATE rooms SET live = 0, count = 0, people = '[]' WHERE live = 1 AND updated_at < ?").bind(now - 6 * 3_600_000),
    env.DB.prepare("DELETE FROM codes WHERE expires_at < ?").bind(now - DAY),
    env.DB.prepare("DELETE FROM knocks WHERE at < ?").bind(now - DAY),
    env.DB.prepare("DELETE FROM code_misses WHERE at < ?").bind(now - DAY),
    env.DB.prepare("DELETE FROM upload_log WHERE at < ?").bind(now - DAY),
    env.DB.prepare("DELETE FROM renewal_links WHERE expires_at < ?").bind(now),
    env.DB.prepare("DELETE FROM renewal_reminders WHERE ends_at < ?").bind(now - 30 * DAY),
  ]);

  await reconcileDonations(env).catch((e) => console.error("[cron] pix da call", e));

  console.log(`[cron] ${tapes.saved} gravações recuperadas, ${tapes.stuck} uploads abandonados`);
}

async function sweepTapes(env: Env, files: R2Bucket, now: number) {
  const stuck = await env.DB.prepare("SELECT * FROM recordings WHERE upload_id IS NOT NULL AND created_at < ?")
    .bind(now - 7 * HOUR)
    .all<Parameters<typeof seal>[1]>();
  let saved = 0;
  for (const r of stuck.results) {
    const ok = await seal(env, r).then(
      () => true,
      () => false,
    );
    if (ok) {
      saved++;
      continue;
    }
    await files
      .resumeMultipartUpload(`tapes/${r.id}.webm`, r.upload_id!)
      .abort()
      .catch(() => {});
    await env.DB.prepare("UPDATE recordings SET upload_id = NULL WHERE id = ?").bind(r.id).run();
  }
  return { stuck: stuck.results.length - saved, saved };
}
