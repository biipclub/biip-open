import type { Recap, Recording, TranscriptLine } from "./types";

const first = (name: string) => name.split(" ")[0].toLowerCase();

export function sketchRecap(recording: Recording, lines: TranscriptLine[], at = Date.now()): Recap | null {
  if (!lines.length && !recording.chapters.length) return null;
  const people = [...new Set(lines.map((l) => first(l.who.name)))];
  const pitches = recording.chapters.filter((c) => c.presenter && c.projectId);
  const longest = [...lines].sort((a, b) => b.text.length - a.text.length).slice(0, 4);
  const said = (from: number, to: number, presenterId: string) =>
    lines
      .filter((l) => l.at >= from && l.at < to && l.who.id !== presenterId)
      .slice(0, 3)
      .map((l) => `${first(l.who.name)}: ${l.text}`);

  return {
    recordingId: recording.id,
    summary: [
      pitches.length
        ? `${pitches.length} ${pitches.length === 1 ? "apresentação" : "apresentações"} (${pitches.map((p) => p.title).join(", ")}).`
        : "papo livre, sem pitch.",
      people.length ? `falaram: ${people.join(", ")}.` : "",
    ]
      .filter(Boolean)
      .join(" "),
    highlights: longest.map((l) => `${first(l.who.name)}: ${l.text}`),
    decisions: [],
    actions: [],
    feedback: pitches.map((p) => ({
      projectId: p.projectId!,
      project: p.title,
      presenter: p.presenter!.name,
      points: said(p.at, recording.chapters.find((c) => c.at > p.at)?.at ?? Infinity, p.presenter!.id),
    })),
    topics: [],
    createdAt: new Date(at).toISOString(),
  };
}
