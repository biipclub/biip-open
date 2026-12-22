import { useEffect, useRef, useState } from "react";
import { IOS, audioContext } from "./audio";

const receivers = new WeakMap<MediaStreamTrack, RTCRtpReceiver>();
export const listenTo = (receiver: RTCRtpReceiver) => receivers.set(receiver.track, receiver);

const loudness = (amplitude: number) => Math.min(1, Math.max(0, (20 * Math.log10(amplitude + 1e-6) + 52) / 42));

type Inbound = { type: string; kind?: string; audioLevel?: number; totalAudioEnergy?: number; totalSamplesDuration?: number };

// Nível de quem fala sem Web Audio (iOS). O audioLevel do getSynchronizationSources só existe se o SFU
// repassa a extensão RTP ssrc-audio-level — sem ela vem vazio e a borda nunca acende. O getStats
// (inbound-rtp) o navegador calcula do áudio decodificado: energia acumulada / duração = volume médio
// desde a última leitura, sem depender do SFU.
async function receiverLevel(receiver: RTCRtpReceiver, last: { energy: number; duration: number }) {
  let inbound: Inbound | undefined;
  (await receiver.getStats()).forEach((s: Inbound) => {
    if (s.type === "inbound-rtp" && (s.kind ?? "audio") === "audio") inbound = s;
  });
  if (inbound?.totalAudioEnergy != null && inbound.totalSamplesDuration != null) {
    const energy = inbound.totalAudioEnergy - last.energy;
    const duration = inbound.totalSamplesDuration - last.duration;
    last.energy = inbound.totalAudioEnergy;
    last.duration = inbound.totalSamplesDuration;
    if (duration > 0) return Math.sqrt(Math.max(0, energy) / duration);
  }
  return inbound?.audioLevel ?? receiver.getSynchronizationSources()[0]?.audioLevel ?? 0;
}

function watchReceiver(receiver: RTCRtpReceiver, onLevel: (v: number) => void) {
  let smooth = 0;
  let busy = false;
  const last = { energy: 0, duration: 0 };
  const iv = setInterval(() => {
    if (busy) return;
    busy = true;
    receiverLevel(receiver, last)
      .then((amplitude) => {
        const level = loudness(amplitude);
        smooth = level > smooth ? level : smooth * 0.6 + level * 0.4;
        onLevel(smooth);
      })
      .catch(() => {})
      .finally(() => (busy = false));
  }, 100);
  return () => clearInterval(iv);
}

function watchLevel(track: MediaStreamTrack, onLevel: (v: number) => void) {
  const receiver = receivers.get(track);
  if (receiver) return watchReceiver(receiver, onLevel);
  if (IOS) return () => {};
  const ctx = audioContext();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  const source = ctx.createMediaStreamSource(new MediaStream([track]));
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  analyser.smoothingTimeConstant = 0.6;
  source.connect(analyser);
  const data = new Uint8Array(analyser.fftSize);
  let raf = 0;
  let smooth = 0;
  const tick = () => {
    analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      const v = (data[i] - 128) / 128;
      sum += v * v;
    }
    const level = loudness(Math.sqrt(sum / data.length));
    smooth = level > smooth ? level : smooth * 0.86 + level * 0.14;
    onLevel(smooth);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    source.disconnect();
  };
}

export const SPEAKING = 0.28;

export function useLevel(track: MediaStreamTrack | null | undefined, fps = 20) {
  const [level, setLevel] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (!track || track.kind !== "audio") return setLevel(0);
    const stop = watchLevel(track, (v) => {
      const now = performance.now();
      if (now - last.current > 1000 / fps) {
        last.current = now;
        setLevel(v);
      }
    });
    return stop;
  }, [track, fps]);
  return level;
}
