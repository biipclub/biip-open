const TZ = "America/Sao_Paulo";

const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: TZ });
const dayMonth = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: TZ });
const clock = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const relative = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
const compact = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });

const ms = (d: string | Date | number) => (typeof d === "number" ? d : typeof d === "string" ? Date.parse(d) : d.getTime());

export const time = (d: string | Date) => clock.format(ms(d)).replace(":00", "h").replace(":", "h");
export const day = (d: string | Date) => dayMonth.format(ms(d)).replace(".", "");
export const weekdayOf = (d: string | Date) => weekday.format(ms(d)).replace("-feira", "");
export const count = (n: number) => (n < 10_000 ? n.toLocaleString("pt-BR") : compact.format(n));

export function ago(d: string | Date | number) {
  const s = Math.round((ms(d) - Date.now()) / 1000);
  const a = Math.abs(s);
  if (a < 45) return "agora";
  if (a < 3600) return relative.format(Math.round(s / 60), "minute");
  if (a < 86_400) return relative.format(Math.round(s / 3600), "hour");
  return relative.format(Math.round(s / 86_400), "day");
}

export function clockTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}

export function duration(seconds: number) {
  const m = Math.round(seconds / 60);
  if (m < 1) return "menos de 1 min";
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`;
}

export const first = (name: string) => name.split(" ")[0];

export const plural = (n: number, one: string, many: string) => `${count(n)} ${n === 1 ? one : many}`;

export function hostOf(url: string) {
  try {
    return new URL(url.startsWith("http") ? url : `https://${url}`).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export const hm = (d: string | Date | number) => clock.format(ms(d));
