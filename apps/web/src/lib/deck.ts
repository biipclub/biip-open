import type { Music, PadId } from "@connect/shared";
import { IOS, audioContext } from "./audio";

/*
 * Som do deck do Call Manager. Nada passa pelo SFU: a moderação manda "pad on/off" e "música X no volume Y",
 * e cada navegador gera o som aqui (Web Audio), sem arquivo nem direito autoral. MP3 próprio toca num <audio>.
 */

type Stop = () => void;

let noiseBuf: AudioBuffer | null = null;
function noise(ctx: AudioContext) {
  if (noiseBuf) return noiseBuf;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

function noiseSource(ctx: AudioContext, loop = true) {
  const s = ctx.createBufferSource();
  s.buffer = noise(ctx);
  s.loop = loop;
  return s;
}

/** Envelope: sobe em `a` segundos até `peak`, fica, e o retorno solta em `r` segundos. */
function env(ctx: AudioContext, out: AudioNode, peak: number, a = 0.01) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, ctx.currentTime);
  g.gain.linearRampToValueAtTime(peak, ctx.currentTime + a);
  g.connect(out);
  return {
    node: g,
    release(r = 0.15) {
      const t = ctx.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + r);
      return t + r + 0.05;
    },
  };
}

/** Batida curta (tom/bumbo): seno caindo de frequência. */
function thump(ctx: AudioContext, out: AudioNode, at: number, from: number, to: number, len: number, vol = 0.9) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + len);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + len + 0.02);
}

/** Ruído filtrado curto (caixa, chimbal, palma, prato). */
function hiss(ctx: AudioContext, out: AudioNode, at: number, len: number, vol: number, freq: number, type: BiquadFilterType = "highpass") {
  const s = noiseSource(ctx, false);
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + len);
  s.connect(f).connect(g).connect(out);
  s.start(at, Math.random() * 1.5);
  s.stop(at + len + 0.02);
}

function tone(ctx: AudioContext, out: AudioNode, at: number, freq: number, len: number, vol: number, type: OscillatorType = "sine") {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, at + len);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + len + 0.02);
}

/** Repete `beat` a cada `every` segundos enquanto o pad estiver apertado. */
function repeat(ctx: AudioContext, every: number, beat: (at: number, i: number) => void): Stop {
  let next = ctx.currentTime + 0.02;
  let i = 0;
  const tick = () => {
    while (next < ctx.currentTime + 0.12) (beat(next, i++), (next += every));
  };
  tick();
  const iv = setInterval(tick, 30);
  return () => clearInterval(iv);
}

const clips = new Map<string, Promise<AudioBuffer>>();
function clip(name: string) {
  return (ctx: AudioContext, out: AudioNode): Stop => {
    let load = clips.get(name);
    if (!load) {
      load = fetch(`/sons/${name}.mp3`)
        .then((r) => r.arrayBuffer())
        .then((b) => ctx.decodeAudioData(b));
      load.catch(() => clips.delete(name));
      clips.set(name, load);
    }
    load
      .then((buffer) => {
        const s = ctx.createBufferSource();
        s.buffer = buffer;
        s.connect(out);
        s.start();
      })
      .catch(() => {});
    return () => {};
  };
}

const PADS: Record<PadId, (ctx: AudioContext, out: AudioNode) => Stop> = {
  impostor: clip("impostor"),
  dexter: clip("dexter"),
  faaah: clip("faaah"),
  chocado: clip("chocado"),
  airhorn(ctx, out) {
    const e = env(ctx, out, 0.32, 0.02);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2600;
    lp.connect(e.node);
    const oscs = [466, 470, 233, 587].map((f) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.connect(lp);
      o.start();
      return o;
    });
    return () => {
      const end = e.release(0.12);
      oscs.forEach((o) => o.stop(end));
    };
  },
  applause(ctx, out) {
    const e = env(ctx, out, 1, 0.25);
    const bed = noiseSource(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2200;
    bp.Q.value = 0.6;
    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.18;
    bed.connect(bp).connect(bedGain).connect(e.node);
    bed.start();
    const claps = repeat(ctx, 0.018, (at) => {
      if (Math.random() < 0.55)
        hiss(
          ctx,
          e.node,
          at + Math.random() * 0.015,
          0.03 + Math.random() * 0.04,
          0.12 + Math.random() * 0.18,
          900 + Math.random() * 1600,
          "bandpass",
        );
    });
    return () => {
      claps();
      bed.stop(e.release(0.8));
    };
  },
  drumroll(ctx, out) {
    const e = env(ctx, out, 1, 0.3);
    const roll = repeat(ctx, 0.045, (at, i) => hiss(ctx, e.node, at, 0.05, 0.22 + (i % 2) * 0.08, 1800, "bandpass"));
    return () => {
      roll();
      // Solta: prato de fechamento.
      const t = ctx.currentTime;
      thump(ctx, out, t, 140, 50, 0.4, 0.8);
      hiss(ctx, out, t, 1.6, 0.5, 5000);
      e.release(0.05);
    };
  },
  rimshot(ctx, out) {
    const t = ctx.currentTime + 0.02;
    thump(ctx, out, t, 220, 120, 0.18, 0.8);
    hiss(ctx, out, t, 0.08, 0.3, 1500, "bandpass");
    thump(ctx, out, t + 0.22, 160, 80, 0.25, 0.9);
    hiss(ctx, out, t + 0.22, 0.08, 0.3, 1200, "bandpass");
    hiss(ctx, out, t + 0.5, 1.2, 0.45, 6000);
    return () => {};
  },
  ding(ctx, out) {
    const t = ctx.currentTime + 0.01;
    tone(ctx, out, t, 1318.5, 1.6, 0.35);
    tone(ctx, out, t, 2637, 1.0, 0.12);
    tone(ctx, out, t + 0.18, 1760, 1.4, 0.25);
    return () => {};
  },
  whoosh(ctx, out) {
    const e = env(ctx, out, 0.6, 0.15);
    const s = noiseSource(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 2;
    bp.frequency.setValueAtTime(300, ctx.currentTime);
    bp.frequency.exponentialRampToValueAtTime(4000, ctx.currentTime + 1.2);
    s.connect(bp).connect(e.node);
    s.start();
    return () => {
      const t = ctx.currentTime;
      bp.frequency.cancelScheduledValues(t);
      bp.frequency.setValueAtTime(bp.frequency.value, t);
      bp.frequency.exponentialRampToValueAtTime(200, t + 0.5);
      s.stop(e.release(0.5));
    };
  },
  crickets(ctx, out) {
    const e = env(ctx, out, 1, 0.05);
    const chirps = repeat(ctx, 0.9, (at) => {
      for (let k = 0; k < 3; k++) tone(ctx, e.node, at + k * 0.07, 4400 + Math.random() * 200, 0.05, 0.08);
      if (Math.random() < 0.5) for (let k = 0; k < 3; k++) tone(ctx, e.node, at + 0.4 + k * 0.07, 4900, 0.05, 0.05);
    });
    return () => {
      chirps();
      e.release(0.3);
    };
  },
  fail(ctx, out) {
    const t = ctx.currentTime + 0.02;
    const notes = [
      [293.7, 0.35],
      [277.2, 0.35],
      [261.6, 0.35],
      [246.9, 1.2],
    ] as const;
    let at = t;
    for (const [f, len] of notes) {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      if (len > 1) {
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        lfo.frequency.value = 6;
        depth.gain.value = 6;
        lfo.connect(depth).connect(o.frequency);
        lfo.start(at);
        lfo.stop(at + len);
      }
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 900;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.25, at + 0.04);
      g.gain.setValueAtTime(0.25, at + len - 0.08);
      g.gain.linearRampToValueAtTime(0, at + len);
      o.connect(lp).connect(g).connect(out);
      o.start(at);
      o.stop(at + len);
      at += len + 0.03;
    }
    return () => {};
  },
};

/** Saída dos pads, com o volume que a moderação escolheu. */
let padOut: GainNode | null = null;
let padVolume = 0.8;
function pads() {
  const ctx = audioContext();
  if (!padOut) {
    padOut = ctx.createGain();
    padOut.gain.value = padVolume;
    padOut.connect(ctx.destination);
  }
  return padOut;
}

export function setPadVolume(v: number) {
  padVolume = v;
  padOut?.gain.setTargetAtTime(v, audioContext().currentTime, 0.05);
}

/** Toca um pad; o retorno para (os de "uma batida" terminam sozinhos). Para sozinho em 20s se ninguém soltar. */
export function playPad(id: PadId): Stop {
  if (IOS) return () => {};
  const ctx = audioContext();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  let stop: Stop | null = PADS[id](ctx, pads());
  const timer = setTimeout(() => end(), 20_000);
  function end() {
    clearTimeout(timer);
    stop?.();
    stop = null;
  }
  return end;
}

// ---------- Música de fundo ----------

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

interface Track {
  bpm: number;
  /** Chamado a cada semicolcheia (16 por compasso). */
  step(ctx: AudioContext, out: AudioNode, at: number, i: number, beat: number): void;
}

function pad(ctx: AudioContext, out: AudioNode, at: number, notes: number[], len: number, vol: number, cutoff = 1200) {
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = cutoff;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + Math.min(0.4, len / 3));
  g.gain.setValueAtTime(vol, at + len * 0.7);
  g.gain.linearRampToValueAtTime(0, at + len);
  lp.connect(g).connect(out);
  for (const n of notes)
    for (const detune of [-6, 6]) {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = midi(n);
      o.detune.value = detune;
      o.connect(lp);
      o.start(at);
      o.stop(at + len + 0.05);
    }
}

const LOFI_CHORDS = [
  [53, 57, 60, 64],
  [52, 55, 59, 62],
  [50, 53, 57, 60],
  [48, 52, 55, 59],
];

const TRACKS: Record<string, Track> = {
  lofi: {
    bpm: 78,
    step(ctx, out, at, i, beat) {
      const s = i % 16;
      const bar = Math.floor(i / 16);
      if (s === 0) pad(ctx, out, at, LOFI_CHORDS[bar % 4], beat * 4, 0.05, 900);
      if (s === 0 || s === 10) thump(ctx, out, at, 120, 45, 0.3, 0.45);
      if (s === 4 || s === 12) hiss(ctx, out, at, 0.12, 0.12, 1800, "bandpass");
      if (s % 2 === 0) hiss(ctx, out, at + (s % 4 === 2 ? beat * 0.08 : 0), 0.04, 0.03, 7000);
      if (s === 6 && bar % 2) tone(ctx, out, at, midi(LOFI_CHORDS[bar % 4][3] + 12), beat * 1.5, 0.05);
    },
  },
  ambient: {
    bpm: 60,
    step(ctx, out, at, i, beat) {
      const s = i % 32;
      const bar = Math.floor(i / 32);
      const roots = [45, 41, 48, 43];
      const r = roots[bar % 4];
      if (s === 0) pad(ctx, out, at, [r, r + 7, r + 12, r + 16], beat * 8.5, 0.045, 700);
      if (s % 6 === 3) tone(ctx, out, at, midi(r + 24 + [0, 7, 12, 14][Math.floor(Math.random() * 4)]), beat * 3, 0.03);
    },
  },
  suspense: {
    bpm: 96,
    step(ctx, out, at, i, beat) {
      const s = i % 16;
      const bar = Math.floor(i / 16);
      if (s === 0 && bar % 2 === 0) pad(ctx, out, at, [33, 40, 45], beat * 8, 0.07, 400);
      if (s % 2 === 0) tone(ctx, out, at, midi(s % 8 === 0 ? 45 : 46), beat * 0.4, 0.06, "sawtooth");
      if (s % 4 === 0) hiss(ctx, out, at, 0.03, 0.04, 8000);
      if (s === 0 && bar % 4 === 3) thump(ctx, out, at, 90, 30, 0.8, 0.5);
    },
  },
  groove: {
    bpm: 112,
    step(ctx, out, at, i, beat) {
      const s = i % 16;
      const bar = Math.floor(i / 16);
      const bass = [41, 41, 44, 39][bar % 4];
      if (s % 4 === 0) thump(ctx, out, at, 130, 45, 0.25, 0.55);
      if (s === 4 || s === 12) hiss(ctx, out, at, 0.1, 0.16, 1400, "bandpass");
      if (s % 4 === 2) hiss(ctx, out, at, 0.05, 0.05, 7500);
      if ([0, 3, 6, 10, 11].includes(s)) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = midi(bass + (s === 11 ? 12 : 0));
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 500;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.12, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + beat * 0.45);
        o.connect(lp).connect(g).connect(out);
        o.start(at);
        o.stop(at + beat * 0.5);
      }
      if (s === 2 || s === 9) pad(ctx, out, at, [bass + 24, bass + 28, bass + 31], beat * 0.4, 0.05, 2000);
    },
  },
};

/** Toca a música de fundo da sala: trilha gerada em loop ou o MP3 que a moderação subiu. */
export class MusicPlayer {
  private out: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private el: HTMLAudioElement | null = null;
  private key = "";

  apply(music: Music | null) {
    const want = music?.playing ? `${music.track}@${music.since}` : "";
    if (want !== this.key) {
      this.stop();
      this.key = want;
      if (music?.playing) this.start(music);
    }
    this.volume(music?.volume ?? 0);
  }

  private volume(v: number) {
    if (this.el) this.el.volume = Math.min(1, v);
    if (this.out) this.out.gain.setTargetAtTime(v, audioContext().currentTime, 0.08);
  }

  private start(music: Music) {
    if (music.track.startsWith("upload:")) {
      const el = new Audio(music.track.slice("upload:".length));
      el.loop = true;
      el.crossOrigin = "anonymous";
      el.volume = music.volume;
      el.addEventListener(
        "loadedmetadata",
        () => {
          // Quem entra no meio cai no mesmo ponto da música que o resto da sala.
          if (Number.isFinite(el.duration) && el.duration > 0) el.currentTime = ((Date.now() - music.since) / 1000) % el.duration;
        },
        { once: true },
      );
      el.play().catch(() => {});
      this.el = el;
      return;
    }
    const track = TRACKS[music.track];
    if (!track || IOS) return;
    const ctx = audioContext();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(ctx.destination);
    const out = this.out;
    const beat = 60 / track.bpm;
    const sixteenth = beat / 4;
    let next = ctx.currentTime + 0.1;
    let i = 0;
    this.timer = setInterval(() => {
      while (next < ctx.currentTime + 0.25) {
        track.step(ctx, out, next, i++, beat);
        next += sixteenth;
      }
    }, 50);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.out) {
      const out = this.out;
      out.gain.setTargetAtTime(0, audioContext().currentTime, 0.1);
      setTimeout(() => out.disconnect(), 800);
    }
    this.out = null;
    if (this.el) {
      this.el.pause();
      this.el.src = "";
    }
    this.el = null;
  }
}
