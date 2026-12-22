import type { Peer } from "@connect/shared";
import { CLAY, pose } from "../../components/clay";
import { faceOf } from "../../lib/face";
import type { Media, Quality } from "./media";

export interface Recorder {
  stop(): Promise<void>;
  /** Tempo gravado, sem contar as pausas. */
  seconds(): number;
  pause(): void;
  resume(): void;
}

interface Source {
  title: string;
  media: Media;
  self(): string | null;
  peers(): Peer[];
  stage(): string | null;
  onChunk(chunk: Blob): void;
}

interface Feed {
  peer: string;
  kind: "cam" | "screen";
  video: HTMLVideoElement;
  stop: () => void;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const W = 1280;
const H = 720;
const TOP = 56;
const GAP = 12;
const SIDE = 240;
const images = new Map<string, HTMLImageElement>();
const img = (src: string, fallback: string) => {
  let i = images.get(src);
  if (!i) {
    i = new Image();
    i.crossOrigin = "anonymous";
    i.onerror = () => i!.src !== new URL(fallback, location.href).href && (i!.src = fallback);
    i.src = src;
    images.set(src, i);
  }
  return i;
};

function feeds(media: Media, hear: (track: MediaStreamTrack, own: boolean) => void) {
  const all = new Map<string, Feed>();
  const pulls = new Map<string, () => void>();

  const open = (key: string, peer: string, kind: Feed["kind"], start: (show: (t: MediaStreamTrack | null) => void) => () => void) => {
    if (all.has(key)) return;
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    const stop = start((t) => {
      video.srcObject = t ? new MediaStream([t]) : null;
      if (t) video.play().catch(() => {});
    });
    all.set(key, { peer, kind, video, stop });
  };

  const sync = (peers: Peer[], self: string | null) => {
    const keep = new Set<string>();
    const quality: Quality = peers.length > 2 ? "low" : "high";
    const own = media.get();
    if (own.micTrack) hear(own.micTrack, true);
    for (const p of peers) {
      const mine = p.id === self;
      const cam = mine && own.cam ? own.camTrack : null;
      const screen = mine && own.sharing ? own.screenTrack : null;
      const wanted: [string, Feed["kind"], (show: (t: MediaStreamTrack | null) => void) => () => void][] = [];
      if (mine && cam) wanted.push([`${p.id}:cam:${cam.id}`, "cam", (show) => (show(cam), () => {})]);
      if (mine && screen) wanted.push([`${p.id}:screen:${screen.id}`, "screen", (show) => (show(screen), () => {})]);
      const camRef = p.tracks.cam;
      const screenRef = p.tracks.screen;
      if (!mine && p.cam && camRef)
        wanted.push([`${p.id}:cam:${camRef.trackName}:${quality}`, "cam", (show) => media.pull(camRef, quality, show)]);
      if (!mine && p.sharing && screenRef)
        wanted.push([`${p.id}:screen:${screenRef.trackName}`, "screen", (show) => media.pull(screenRef, null, show)]);
      for (const [key, kind, start] of wanted) {
        keep.add(key);
        open(key, p.id, kind, start);
      }
      const micRef = p.tracks.mic;
      if (!mine && micRef) {
        const key = `${p.id}:mic:${micRef.trackName}`;
        keep.add(key);
        if (!pulls.has(key))
          pulls.set(
            key,
            media.pull(micRef, null, (t) => t && hear(t, false)),
          );
      }
    }
    for (const [key, f] of all)
      if (!keep.has(key)) {
        f.stop();
        f.video.srcObject = null;
        all.delete(key);
      }
    for (const [key, stop] of pulls)
      if (!keep.has(key)) {
        stop();
        pulls.delete(key);
      }
  };

  const find = (peer: string, kind: Feed["kind"]) => {
    for (const f of all.values()) if (f.peer === peer && f.kind === kind && f.video.readyState >= 2 && f.video.videoWidth) return f.video;
    return null;
  };

  const close = () => {
    all.forEach((f) => f.stop());
    pulls.forEach((stop) => stop());
    all.clear();
    pulls.clear();
  };

  return { sync, find, close };
}

function grid(n: number, area: Box) {
  const cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4;
  const rows = Math.ceil(n / cols);
  const w = (area.w - GAP * (cols - 1)) / cols;
  const h = Math.min((area.h - GAP * (rows - 1)) / rows, (w * 9) / 16);
  return (i: number): Box => ({ x: area.x + (i % cols) * (w + GAP), y: area.y + Math.floor(i / cols) * (h + GAP), w, h });
}

function fit(c: CanvasRenderingContext2D, v: HTMLVideoElement, r: Box, cover: boolean) {
  const k = (cover ? Math.max : Math.min)(r.w / v.videoWidth, r.h / v.videoHeight);
  c.drawImage(v, r.x + (r.w - v.videoWidth * k) / 2, r.y + (r.h - v.videoHeight * k) / 2, v.videoWidth * k, v.videoHeight * k);
}

function tile(c: CanvasRenderingContext2D, r: Box, p: Peer, v: HTMLVideoElement | null) {
  c.save();
  c.beginPath();
  c.roundRect(r.x, r.y, r.w, r.h, 14);
  c.clip();
  if (v) fit(c, v, r, true);
  else {
    c.fillStyle = "#1a1916";
    c.fillRect(r.x, r.y, r.w, r.h);
    c.fillStyle = CLAY[p.user.clay];
    c.globalAlpha = 0.18;
    c.fillRect(r.x, r.y, r.w, r.h);
    c.globalAlpha = 1;
    const face = img(faceOf(p.user), pose(p.user.pose));
    const side = Math.min(r.w, r.h) * 0.46;
    if (face.complete && face.naturalWidth) c.drawImage(face, r.x + (r.w - side) / 2, r.y + (r.h - side) / 2, side, side);
  }
  const name = p.user.name.split(" ")[0].toLowerCase();
  c.fillStyle = "rgba(18,17,15,0.8)";
  c.fillRect(r.x + 8, r.y + r.h - 32, Math.min(r.w - 16, 12 + name.length * 8.5), 24);
  c.fillStyle = "#f1ece2";
  c.font = "600 14px 'Archivo Variable', sans-serif";
  c.fillText(name, r.x + 14, r.y + r.h - 15);
  c.restore();
}

function draw(c: CanvasRenderingContext2D, src: Source, find: ReturnType<typeof feeds>["find"], started: number) {
  c.fillStyle = "#11100e";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#e7b23f";
  c.font = "700 20px 'Archivo Variable', sans-serif";
  c.fillText(src.title, 20, 36);
  const s = Math.floor((Date.now() - started) / 1000);
  c.fillStyle = "#a39d91";
  c.font = "500 16px 'Geist Mono Variable', monospace";
  c.fillText(
    `${Math.floor(s / 3600) ? `${Math.floor(s / 3600)}:` : ""}${Math.floor((s / 60) % 60)}:${String(s % 60).padStart(2, "0")}`,
    W - 96,
    36,
  );

  const peers = src.peers();
  const stage = src.stage();
  const sharer = [...(stage ? peers.filter((p) => p.user.id === stage) : []), ...peers].find((p) => find(p.id, "screen"));
  const screen = sharer && find(sharer.id, "screen");
  if (!sharer || !screen) {
    const at = grid(Math.min(peers.length, 16), { x: GAP, y: TOP + GAP, w: W - GAP * 2, h: H - TOP - GAP * 2 });
    peers.slice(0, 16).forEach((p, i) => tile(c, at(i), p, find(p.id, "cam")));
    return;
  }
  const main = { x: GAP, y: TOP + GAP, w: W - SIDE - GAP * 3, h: H - TOP - GAP * 2 };
  c.fillStyle = "#000";
  c.fillRect(main.x, main.y, main.w, main.h);
  fit(c, screen, main, false);
  const side = [sharer, ...peers.filter((p) => p.id !== sharer.id)].slice(0, 4);
  const h = (SIDE * 9) / 16;
  side.forEach((p, i) => tile(c, { x: W - SIDE - GAP, y: TOP + GAP + i * (h + GAP), w: SIDE, h }, p, find(p.id, "cam")));
}

export function record(src: Source): Recorder {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  const started = Date.now();

  const audio = new AudioContext();
  audio.resume().catch(() => {});
  const mix = audio.createMediaStreamDestination();
  const gate = audio.createGain();
  gate.connect(mix);
  const wired = new Set<string>();
  const hear = (t: MediaStreamTrack, own: boolean) => {
    if (wired.has(t.id) || t.readyState !== "live") return;
    wired.add(t.id);
    audio.createMediaStreamSource(new MediaStream([t])).connect(own ? gate : mix);
  };
  const live = feeds(src.media, hear);
  const sync = () => {
    live.sync(src.peers(), src.self());
    gate.gain.value = src.media.get().mic ? 1 : 0;
  };
  sync();
  const resync = setInterval(sync, 1000);

  let raf = 0;
  const tick = () => {
    draw(c, src, live.find, started);
    raf = requestAnimationFrame(tick);
  };
  tick();
  const backup = setInterval(() => document.hidden && draw(c, src, live.find, started), 1000 / 15);

  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...mix.stream.getAudioTracks()]);
  const type =
    ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 1_400_000 });
  rec.ondataavailable = (e) => e.data.size && src.onChunk(e.data);
  rec.start(5000);

  let paused = 0;
  let pausedAt: number | null = null;
  return {
    seconds: () => ((pausedAt ?? Date.now()) - started - paused) / 1000,
    pause: () => {
      if (rec.state !== "recording") return;
      rec.pause();
      pausedAt = Date.now();
    },
    resume: () => {
      if (rec.state !== "paused" || pausedAt === null) return;
      rec.resume();
      paused += Date.now() - pausedAt;
      pausedAt = null;
    },
    stop: () =>
      new Promise<void>((resolve) => {
        rec.onstop = () => {
          cancelAnimationFrame(raf);
          clearInterval(backup);
          clearInterval(resync);
          live.close();
          audio.close();
          resolve();
        };
        if (rec.state === "inactive") rec.onstop(new Event("stop"));
        else rec.stop();
      }),
  };
}
