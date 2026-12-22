import type { Env } from "../env";

type Props = Record<string, unknown>;

/** Capture server-side events. Uses the project key (phc_…) — same as the web SDK. */
export async function capture(env: Env, distinctId: string, event: string, properties: Props = {}) {
  const key = env.POSTHOG_PROJECT_KEY;
  if (!key) return;
  const host = (env.POSTHOG_HOST || "https://us.i.posthog.com").replace(/\/$/, "");
  try {
    await fetch(`${host}/i/v0/e/`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        api_key: key,
        event,
        distinct_id: distinctId,
        properties: { ...properties, $lib: "biip-connect-worker" },
        timestamp: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(4000),
    });
  } catch (e) {
    console.error("[posthog]", event, e);
  }
}

/** Existing Funil de ativação uses server_* names; also emit the new funnel names. */
export async function trackLoginCodeSent(env: Env, email: string) {
  const id = email.toLowerCase();
  await Promise.all([capture(env, id, "login_code_sent", { email: id }), capture(env, id, "server_login_code_sent", { email: id })]);
}

export async function trackLoginCompleted(env: Env, userId: string, props: Props = {}) {
  await Promise.all([capture(env, userId, "login_completed", props), capture(env, userId, "server_login", props)]);
}
