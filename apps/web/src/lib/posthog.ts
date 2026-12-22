import posthog from "posthog-js";

// Read at runtime via import.meta.env; when the Vite env is missing at build,
// callers must still keep the capture call so DCE doesn't strip event names.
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

export function track(event: string, properties?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  if (!ready) initPosthog();
  // Always invoke capture so DCE cannot erase call sites / event names.
  posthog.capture(event, properties);
}

export function identifyUser(id: string, traits?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  if (!ready) initPosthog();
  if (!ready) return;
  posthog.identify(id, traits);
}

/** Liga o distinct_id anônimo/email ao user id do app (funil + experimento). */
export function aliasUser(userId: string) {
  if (typeof window === "undefined") return;
  if (!ready) initPosthog();
  if (!ready) return;
  try {
    posthog.alias(userId);
  } catch {
    /* alias pode falhar se já for o mesmo id — ok */
  }
}

export function resetPosthog() {
  if (!ready) return;
  posthog.reset();
}

export type CheckoutMethod = "pix" | "card";

export function trackLpCta(section: string) {
  track("lp_cta_clicked", { section });
}

/** Primeiro email capturado: person property + evento do funil. */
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

export function trackCheckoutStarted(method: CheckoutMethod, section?: string) {
  track("checkout_started", { payment_method: method, section });
}

export function trackWhatsappJoined(section?: string) {
  track("whatsapp_group_joined_clicked", { section });
}

export function openWhatsapp(url: string, section: string) {
  trackWhatsappJoined(section);
  window.open(url, "_blank", "noreferrer");
}
