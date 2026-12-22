import type { User } from "@connect/shared";

export interface Env {
  DB: D1Database;
  FILES?: R2Bucket;
  ROOMS: DurableObjectNamespace;
  BROWSER?: Fetcher;
  ASSETS: Fetcher;

  ADMINS: string;

  APP_URL?: string;

  REALTIME_APP_ID?: string;
  REALTIME_APP_TOKEN?: string;

  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;

  ABACATEPAY_API_KEY?: string;
  WHATSAPP_GROUP_URL?: string;

  /** Public PostHog project key (phc_…). Used by the Worker to capture server events. */
  POSTHOG_PROJECT_KEY?: string;
  POSTHOG_HOST?: string;
}

/** `nonce`: o nonce da CSP desta resposta, pra os scripts inline que o servidor monta. */
export type Ctx = { Bindings: Env; Variables: { me: User; nonce: string } };
