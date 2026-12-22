import { useSyncExternalStore } from "react";
import type { Recording } from "@connect/shared";

interface Left {
  roomId: string;
  seconds: number;
  recording: Recording | null;
}

interface CallState {
  roomId: string | null;
  left: Left | null;
}

let state: CallState = { roomId: null, left: null };
const listeners = new Set<() => void>();

const set = (patch: Partial<CallState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export const joinCall = (roomId: string) => set({ roomId, left: null });
export const leaveCall = (left: Left | null) => set({ roomId: null, left });
export const forgetCall = () => set({ left: null });

export const getCall = () => state;

export const useCall = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
