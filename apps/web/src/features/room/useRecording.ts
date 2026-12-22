import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type { Chapter, ClientMessage, EventKind, Recording, TranscriptLine } from "@connect/shared";
import { api, ApiError } from "../../lib/api";
import { queryClient, keys } from "../../lib/queries";
import { cue } from "../../lib/sound";
import { notify } from "../../components/Island";
import type { Media } from "./media";
import { record, type Recorder } from "./recorder";
import type { RoomView } from "./store";

interface Options {
  roomId: string;
  eventId: string | null;
  kind: EventKind;
  title: string;
  view: RoomView;
  media: Media | null;
  send: (m: ClientMessage) => void;
}

const PART = 8 * 1024 * 1024;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function retry<T>(run: () => Promise<T>, tries = 10): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await run();
    } catch (e) {
      if (i >= tries - 1) throw e;
      await wait(Math.min(2 ** i, 20) * 1000);
    }
  }
}

class Tape {
  private held: Blob[] = [];
  private size = 0;
  private n = 0;
  private queue: Promise<unknown> = Promise.resolve();
  ticket: Promise<{ id: string; uploadId: string }> = new Promise(() => {});

  constructor(private at: () => number) {}

  open(ticket: Promise<{ id: string; uploadId: string }>) {
    this.ticket = ticket;
    ticket.catch(() => {});
  }

  add(chunk: Blob) {
    this.held.push(chunk);
    this.size += chunk.size;
    while (this.size >= PART) this.cut(PART);
  }

  private cut(bytes: number) {
    const all = new Blob(this.held);
    const rest = all.slice(bytes);
    this.held = rest.size ? [rest] : [];
    this.size = rest.size;
    const part = all.slice(0, bytes);
    const n = ++this.n;
    const at = this.at();
    this.queue = this.queue.then(async () => {
      const { id, uploadId } = await this.ticket;
      await retry(() => api.putPart(id, uploadId, n, part, at));
    });
  }

  async close() {
    if (this.size || !this.n) this.cut(this.size);
    await this.queue;
    return this.ticket;
  }
}

export function useRecording({ roomId, eventId, kind, title, view, media, send }: Options) {
  const router = useRouter();
  const recorder = useRef<Recorder | null>(null);
  const tape = useRef<Tape | null>(null);
  const started = useRef(0);
  const chapters = useRef<Chapter[]>([]);
  const transcript = useRef<TranscriptLine[]>([]);
  const people = useRef(new Map<string, Recording["people"][number]>());
  const peers = useRef(view.peers);
  peers.current = view.peers;
  const self = useRef(view.self);
  self.current = view.self;
  const stage = useRef<string | null>(null);
  stage.current = view.state?.presentation?.presenter.id ?? null;
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Recording | null>(null);

  const mine = !!view.state?.recording && view.state.recording.by === view.self;
  // Segundos de gravação (sem as pausas): marca capítulos e falas no ponto certo do vídeo.
  const at = () => Math.round(recorder.current?.seconds() ?? 0);

  useEffect(() => {
    if (!recorder.current) return;
    view.peers.forEach((p) => people.current.set(p.user.id, p.user));
  }, [view.peers]);

  const presenter = view.state?.presentation?.presenter.id;
  useEffect(() => {
    const p = view.state?.presentation;
    if (!recorder.current || !p) return;
    chapters.current.push({
      at: at(),
      title: p.project ? `${p.project.name}, por ${p.presenter.name.split(" ")[0]}` : `${p.presenter.name.split(" ")[0]} apresenta`,
      presenter: p.presenter,
      projectId: p.project?.id,
    });
  }, [presenter]);

  const start = () => {
    if (!media) return;
    const t = new Tape(at);
    try {
      recorder.current = record({
        title,
        media,
        self: () => self.current,
        peers: () => [...peers.current.values()],
        stage: () => stage.current,
        onChunk: (chunk) => t.add(chunk),
      });
    } catch {
      notify("Esse navegador não conseguiu gravar a sala. Tenta pelo Chrome.", "warn");
      return;
    }
    started.current = Date.now();
    chapters.current = [{ at: 0, title: "abertura" }];
    transcript.current = [];
    people.current = new Map([...peers.current.values()].map((p) => [p.user.id, p.user]));
    tape.current = t;
    t.open(
      api.openRecording({
        roomId,
        eventId,
        title,
        kind,
        startedAt: new Date(started.current).toISOString(),
        people: [...people.current.values()],
      }),
    );
    send({ t: "record", on: true });
    cue("rec", 0.05);
    notify("Gravando. Fica salvo até domingo.", "info");
    t.ticket.catch((e) => {
      if (tape.current !== t) return;
      const r = recorder.current;
      recorder.current = null;
      tape.current = null;
      r?.stop();
      send({ t: "record", on: false });
      notify(e instanceof ApiError && e.status === 403 ? e.message : "Não deu pra começar a gravação. Tenta de novo.", "warn");
    });
  };

  const stop = async () => {
    const r = recorder.current;
    const t = tape.current;
    if (!r || !t) return null;
    recorder.current = null;
    tape.current = null;
    send({ t: "record", on: false });
    setSaving(true);
    const duration = Math.round(r.seconds());
    await r.stop();
    try {
      const { id, uploadId } = await t.close();
      const recording = await retry(
        () =>
          api.finishRecording(id, {
            uploadId,
            duration,
            chapters: chapters.current,
            people: [...people.current.values()],
            transcript: transcript.current,
          }),
        5,
      );
      setSaved(recording);
      queryClient.invalidateQueries({ queryKey: keys.recordings });
      queryClient.invalidateQueries({ queryKey: keys.notices });
      notify("Gravação salva. Quem estava na sala recebe o aviso.", "ok", {
        label: "ver",
        run: () => router.history.push(`/gravacoes/${recording.id}`),
      });
      return recording;
    } catch {
      notify("A internet caiu no meio do envio. O que já subiu da gravação aparece nas gravações em até um dia.", "warn", undefined, 9000);
      return null;
    } finally {
      setSaving(false);
    }
  };

  const busy = mine || saving;
  useEffect(() => {
    if (!busy) return;
    const hold = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", hold);
    return () => removeEventListener("beforeunload", hold);
  }, [busy]);

  const stopRef = useRef(stop);
  stopRef.current = stop;
  useEffect(() => () => void stopRef.current(), []);

  const pause = (on: boolean) => {
    const r = recorder.current;
    if (!r) return;
    if (on) r.pause();
    else r.resume();
    send({ t: "record:pause", paused: on });
    notify(on ? "Gravação pausada." : "Gravação retomada.", "info");
  };

  return {
    recording: mine,
    paused: mine && !!view.state?.recording?.paused,
    saving,
    saved,
    toggle: () => (recorder.current ? stop() : start()),
    start: () => !recorder.current && start(),
    stop,
    pause,
  };
}
