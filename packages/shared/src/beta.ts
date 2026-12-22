import type { PublicUser } from "./types";

export const BETA_PLATFORMS = ["web", "mobile", "desktop"] as const;
export type BetaPlatform = (typeof BETA_PLATFORMS)[number];

export const BETA_RESULTS = ["ok", "hard", "fail"] as const;
export type BetaResult = (typeof BETA_RESULTS)[number];

export const BETA_SEVERITIES = ["leve", "médio", "grave", "bloqueia"] as const;
export type BetaSeverity = (typeof BETA_SEVERITIES)[number];

export const BETA_PAY = ["sim", "talvez", "não"] as const;
export type BetaPay = (typeof BETA_PAY)[number];

export const BETA_GIFT = 2;
export const BETA_HOLD = 48 * 3600_000;
export const BETA_MAX_SLOTS = 10;
export const BETA_MAX_MISSIONS = 5;
export const BETA_MAX_BUGS = 10;

export interface BetaStep {
  result: BetaResult | null;
  note: string;
}

export interface BetaBug {
  severity: BetaSeverity;
  title: string;
  steps: string;
}

export interface BetaTest {
  id: string;
  owner: PublicUser;
  name: string;
  url: string;
  pitch: string;
  platform: BetaPlatform;
  missions: string[];
  slots: number;
  taken: number;
  sent: number;
  status: "open" | "closed";
  createdAt: string;
  mine: boolean;
  mission: { id: string; status: "doing" | "sent" } | null;
}

export interface BetaReport {
  id: string;
  tester: PublicUser;
  status: "doing" | "sent";
  steps: BetaStep[];
  bugs: BetaBug[];
  impression: number | null;
  nps: number | null;
  pay: BetaPay | null;
  summary: string;
  useful: boolean | null;
  startedAt: string;
  sentAt: string | null;
}

export interface BetaBoard {
  credits: number | null;
  tests: BetaTest[];
}

export interface BetaDetail {
  test: BetaTest;
  reports: BetaReport[];
  credits: number | null;
}

export interface BetaDraft {
  steps: BetaStep[];
  bugs: BetaBug[];
  impression: number | null;
  nps: number | null;
  pay: BetaPay | null;
  summary: string;
}
