import type { ConnectEvent } from "@connect/shared";

const stamp = (ms: number) =>
  new Date(ms)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

/** Link que abre o "novo evento" do Google Agenda já preenchido. */
export function googleCalendarUrl(e: ConnectEvent) {
  const start = Date.parse(e.startsAt);
  const arena = "https://biip.club/arena";
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${stamp(start)}/${stamp(start + e.duration * 60_000)}`,
    details: `${e.description}\n\nEntrar pela arena: ${arena}`.trim(),
    location: arena,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}
