import { useEffect, useState } from "react";

export type Permission = "unknown" | "granted" | "denied" | "missing";

interface Devices {
  mics: MediaDeviceInfo[];
  cams: MediaDeviceInfo[];
  speakers: MediaDeviceInfo[];
}

async function listDevices(): Promise<Devices> {
  const all = await navigator.mediaDevices.enumerateDevices();
  return {
    mics: all.filter((d) => d.kind === "audioinput"),
    cams: all.filter((d) => d.kind === "videoinput"),
    speakers: all.filter((d) => d.kind === "audiooutput"),
  };
}

export function useDevices() {
  const [devices, setDevices] = useState<Devices>({ mics: [], cams: [], speakers: [] });
  useEffect(() => {
    if (!navigator.mediaDevices) return;
    const read = () =>
      listDevices()
        .then(setDevices)
        .catch(() => {});
    read();
    navigator.mediaDevices.addEventListener("devicechange", read);
    return () => navigator.mediaDevices.removeEventListener("devicechange", read);
  }, []);
  return devices;
}

export const CAMERA: MediaTrackConstraints = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
export const MIC: MediaTrackConstraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };

export async function openMedia(want: { mic?: string | null | false; cam?: string | null | false }) {
  if (!navigator.mediaDevices?.getUserMedia) return { stream: null, error: "missing" as Permission };
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: want.mic === false ? false : { ...MIC, ...(want.mic ? { deviceId: { exact: want.mic } } : {}) },
      video: want.cam === false ? false : { ...CAMERA, ...(want.cam ? { deviceId: { exact: want.cam } } : {}) },
    });
    return { stream, error: null };
  } catch (e) {
    const name = (e as DOMException).name;
    return { stream: null, error: (name === "NotAllowedError" || name === "SecurityError" ? "denied" : "missing") as Permission };
  }
}

export const stopStream = (s: MediaStream | null | undefined) => s?.getTracks().forEach((t) => t.stop());

export const deviceLabel = (d: MediaDeviceInfo, i: number, kind: string) =>
  d.label.replace(/\([0-9a-f]{4}:[0-9a-f]{4}\)$/i, "").trimEnd() || `${kind} ${i + 1}`;
