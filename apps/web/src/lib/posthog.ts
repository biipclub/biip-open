import posthog from "posthog-js";

const KEY = import.meta.env.VITE_PUBLIC_POSTHOG_KEY as string | undefined;
const HOST = (import.meta.env.VITE_PUBLIC_POSTHOG_HOST as string | undefined) || "https://us.i.posthog.com";

let ready = false;

export function initPosthog() {
  if (ready || typeof window === "undefined") return;
  if (!KEY) return;
  posthog.init(KEY, {
    api_host: HOST,
    person_profiles: "identified_only",
    capture_pageview: true,
    capture_pageleave: true,
    persistence: "localStorage+cookie",
  });
  ready = true;
}

function track(event: string, properties?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  if (!ready) initPosthog();
  posthog.capture(event, properties);
}

export function identifyUser(id: string, traits?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  if (!ready) initPosthog();
  if (!ready) return;
  posthog.identify(id, traits);
}

function aliasUser(userId: string) {
  if (typeof window === "undefined") return;
  if (!ready) initPosthog();
  if (!ready) return;
  try {
    posthog.alias(userId);
  } catch {}
}

export function resetPosthog() {
  if (!ready) return;
  posthog.reset();
}

export function trackLoginCodeSent(email: string) {
  const id = email.trim().toLowerCase();
  if (!id) return;
  identifyUser(id, { email: id });
  track("login_code_sent", { email: id, $set: { email: id } });
}

export function trackLoginCompleted(userId: string, props?: Record<string, unknown>) {
  const email = typeof props?.email === "string" ? props.email.toLowerCase() : undefined;
  if (email) aliasUser(userId);
  identifyUser(userId, { ...props, ...(email ? { email } : {}) });
  track("login_completed", { ...props, ...(email ? { email } : {}) });
}
