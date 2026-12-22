import { useEffect, useState, useSyncExternalStore } from "react";
import type { Observable } from "rxjs";
import type { PeerTracks, TrackRef } from "@connect/shared";
import { getPrefs, setPrefs } from "../../lib/prefs";
import { CAMERA, MIC } from "../../lib/devices";
import { listenTo } from "../../lib/level";

export interface MediaState {
  mic: boolean;
  cam: boolean;
  sharing: boolean;
  micTrack: MediaStreamTrack | null;
  camTrack: MediaStreamTrack | null;
  screenTrack: MediaStreamTrack | null;
  error: string | null;
  micFailure: MicFailure | null;
}

export type MicFailure = { reason: "denied" | "busy" | "missing"; at: number };

export type Quality = "high" | "low" | null;

/** O mínimo pra receber vídeo e áudio dos outros: é o que quem só assiste tem. */
export interface Puller {
  pull(ref: TrackRef, quality: Quality, onTrack: (t: MediaStreamTrack | null) => void): () => void;
  stop(): void;
}

export interface Media extends Puller {
  get(): MediaState;
  subscribe(fn: () => void): () => void;
  toggleMic(): void;
  toggleCam(): void;
  toggleShare(): void;
  switchDevice(kind: "mic" | "cam", deviceId: string | null): void;
  onTracks(fn: (t: PeerTracks) => void): void;
}

class Store {
  state: MediaState;
  private fns = new Set<() => void>();
  constructor(mic: boolean, cam: boolean) {
    this.state = { mic, cam, sharing: false, micTrack: null, camTrack: null, screenTrack: null, error: null, micFailure: null };
  }
  set(patch: Partial<MediaState>) {
    this.state = { ...this.state, ...patch };
    this.fns.forEach((f) => f());
  }
  subscribe = (fn: () => void) => {
    this.fns.add(fn);
    return () => this.fns.delete(fn);
  };
}

type Party = InstanceType<typeof import("partytracks/client").PartyTracks>;

const GESTURES = ["pointerdown", "keydown", "touchend"] as const;
const healthy = (t: MediaStreamTrack | null): t is MediaStreamTrack => !!t && t.readyState === "live" && !t.muted;

function microphone(store: Store, emit: (t: MediaStreamTrack) => void) {
  let device = getPrefs().mic;
  let track: MediaStreamTrack | null = null;
  let pending: Promise<MediaStreamTrack | null> | null = null;
  let armed = false;

  const open = () =>
    navigator.mediaDevices
      .getUserMedia({ audio: { ...MIC, ...(device ? { deviceId: { ideal: device } } : {}) } })
      .catch((e: DOMException) => {
        if (!device || e.name === "NotAllowedError" || e.name === "SecurityError") throw e;
        device = null;
        setPrefs({ mic: null });
        return navigator.mediaDevices.getUserMedia({ audio: MIC });
      });

  const acquire = () =>
    (pending ??= open()
      .then((stream) => {
        const next = stream.getAudioTracks()[0];
        const old = track;
        next.enabled = store.state.mic;
        next.addEventListener("mute", stalled);
        next.addEventListener("unmute", disarm);
        next.addEventListener("ended", stalled);
        track = next;
        emit(next);
        store.set({ micTrack: next, error: null, micFailure: null });
        old?.stop();
        if (next.muted) stalled();
        return next;
      })
      .catch((e: DOMException) => {
        const reason =
          e?.name === "NotAllowedError" || e?.name === "SecurityError" ? "denied" : e?.name === "NotFoundError" ? "missing" : "busy";
        store.set({ mic: false, error: "mic", micFailure: { reason, at: Date.now() } });
        return null;
      })
      .finally(() => (pending = null)));

  const retry = () => {
    disarm();
    if (store.state.mic && !healthy(track)) acquire();
  };
  function disarm() {
    if (!armed) return;
    armed = false;
    for (const type of GESTURES) document.removeEventListener(type, retry, { capture: true });
  }
  function stalled() {
    if (armed || !store.state.mic) return;
    armed = true;
    for (const type of GESTURES) document.addEventListener(type, retry, { capture: true });
  }
  const onVisible = () => document.visibilityState === "visible" && retry();
  document.addEventListener("visibilitychange", onVisible);

  const on = async () => {
    store.set({ mic: true });
    const live = healthy(track) ? track : await acquire();
    if (!live || !store.state.mic) return;
    live.enabled = true;
  };
  const off = () => {
    if (track) track.enabled = false;
    store.set({ mic: false });
    disarm();
  };

  return {
    start: () => store.state.mic && acquire(),
    toggle: () => (store.state.mic ? off() : on()),
    use: (deviceId: string | null) => {
      device = deviceId;
      if (track) acquire();
    },
    stop: () => {
      disarm();
      document.removeEventListener("visibilitychange", onVisible);
      track?.stop();
    },
  };
}

// Cada faixa remota é puxada uma vez só, por mais tiles que a mostrem.
async function puller(party: Party): Promise<Puller["pull"]> {
  const { of, BehaviorSubject, finalize, shareReplay } = await import("rxjs");
  const pulls = new Map<string, Observable<MediaStreamTrack>>();
  return (ref, quality, onTrack) => {
    const key = `${ref.sessionId}/${ref.trackName}/${quality ?? "-"}`;
    let track$ = pulls.get(key);
    if (!track$) {
      const layers = quality ? { simulcast: { preferredRid$: new BehaviorSubject(quality === "high" ? "f" : "h") } } : undefined;
      track$ = party.pull(of(ref), layers).pipe(
        finalize(() => pulls.delete(key)),
        shareReplay({ bufferSize: 1, refCount: true }),
      );
      pulls.set(key, track$);
    }
    const sub = track$.subscribe(onTrack);
    return () => sub.unsubscribe();
  };
}

export async function startMedia(): Promise<Media> {
  await import("webrtc-adapter");
  const { PartyTracks, getCamera, getScreenshare } = await import("partytracks/client");
  const { of, ReplaySubject } = await import("rxjs");
  const prefs = getPrefs();
  const store = new Store(prefs.micOnJoin, prefs.camOnJoin);
  const party = new PartyTracks({ prefix: "/partytracks" });
  const micTrack$ = new ReplaySubject<MediaStreamTrack>(1);
  const mic = microphone(store, (t) => micTrack$.next(t));
  const cam = getCamera({ broadcasting: prefs.camOnJoin, constraints: CAMERA });
  const screen = getScreenshare({ audio: false });
  const tracks: PeerTracks = {};
  let report: (t: PeerTracks) => void = () => {};

  const prefer = async (deviceId: string | null) => {
    if (!deviceId) return;
    const all = await navigator.mediaDevices.enumerateDevices();
    const device = all.find((d) => d.deviceId === deviceId && d.kind === "videoinput");
    if (device) cam.setPreferredDevice(device);
  };
  prefer(prefs.cam);

  const subs = [
    cam.broadcastTrack$.subscribe((t) => store.set({ camTrack: t.readyState === "live" && t.enabled ? t : null })),
    cam.isBroadcasting$.subscribe((on) => store.set({ cam: on })),
    screen.video.broadcastTrack$.subscribe((t) => store.set({ screenTrack: t })),
    screen.isBroadcasting$.subscribe((on) => store.set({ sharing: on, ...(on ? {} : { screenTrack: null }) })),
    party.transceiver$.subscribe((t) => t.receiver.track.kind === "audio" && listenTo(t.receiver)),
    cam.error$.subscribe(() => store.set({ error: "cam" })),
  ];
  const encodings = of<RTCRtpEncodingParameters[]>([
    { rid: "f", maxBitrate: 1_200_000, maxFramerate: 30 },
    { rid: "h", maxBitrate: 300_000, scaleResolutionDownBy: 2.5, maxFramerate: 20 },
  ]);
  const push = (key: keyof PeerTracks, track$: Parameters<typeof party.push>[0], opts?: Parameters<typeof party.push>[1]) =>
    party.push(track$, opts).subscribe((meta) => {
      if (!meta.sessionId || !meta.trackName) return;
      tracks[key] = { sessionId: meta.sessionId, trackName: meta.trackName, location: "remote" };
      report({ ...tracks });
    });
  subs.push(
    push("mic", micTrack$),
    push("cam", cam.broadcastTrack$, { sendEncodings$: encodings }),
    push("screen", screen.video.broadcastTrack$),
  );

  mic.start();
  const pull = await puller(party);
  return {
    get: () => store.state,
    subscribe: store.subscribe,
    toggleMic: () => mic.toggle(),
    toggleCam: () => cam.toggleBroadcasting(),
    toggleShare: () => screen.toggleBroadcasting(),
    switchDevice: (kind, deviceId) => {
      setPrefs(kind === "mic" ? { mic: deviceId } : { cam: deviceId });
      if (kind === "mic") mic.use(deviceId);
      else prefer(deviceId);
    },
    onTracks: (fn) => {
      report = fn;
      fn({ ...tracks });
    },
    pull,
    stop: () => {
      subs.forEach((s) => s.unsubscribe());
      mic.stop();
    },
  };
}

export function useMediaState(media: Media | null) {
  return useSyncExternalStore(
    (fn) => media?.subscribe(fn) ?? (() => {}),
    () => media?.get() ?? null,
  );
}

export function usePulled(media: Puller | null, ref: TrackRef | undefined, quality: Quality) {
  const [track, setTrack] = useState<MediaStreamTrack | null>(null);
  useEffect(() => {
    if (!media || !ref) return setTrack(null);
    return media.pull(ref, quality, setTrack);
  }, [media, ref?.sessionId, ref?.trackName, quality]);
  return track;
}
