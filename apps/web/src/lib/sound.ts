import { IOS, audioContext } from "./audio";
import { getPrefs } from "./prefs";

type Cue = "join" | "leave" | "pop" | "hand" | "send" | "star" | "rec" | "turn" | "cash";

const NOTES: Record<Cue, [number, number][]> = {
  join: [
    [523, 0],
    [784, 0.07],
  ],
  leave: [
    [659, 0],
    [440, 0.08],
  ],
  pop: [[880, 0]],
  hand: [
    [698, 0],
    [880, 0.06],
    [1047, 0.12],
  ],
  send: [[1175, 0]],
  star: [
    [988, 0],
    [1319, 0.05],
  ],
  rec: [
    [440, 0],
    [440, 0.18],
  ],
  turn: [
    [523, 0],
    [659, 0.1],
    [784, 0.2],
    [1047, 0.3],
  ],
  cash: [
    [1319, 0],
    [1568, 0.06],
    [2093, 0.12],
    [2637, 0.2],
  ],
};

export function cue(name: Cue, volume = 0.05) {
  if (!getPrefs().sounds || IOS) return;
  try {
    const ctx = audioContext();
    const t0 = ctx.currentTime + 0.01;
    for (const [freq, at] of NOTES[name]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t0 + at);
      gain.gain.linearRampToValueAtTime(volume, t0 + at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0 + at);
      osc.stop(t0 + at + 0.25);
    }
  } catch {}
}
