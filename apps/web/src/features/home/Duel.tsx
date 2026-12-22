import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

const FW = 64;
const FH = 48;
const LANE = 62;
const TICK = 105;
const SPEED = 34;
const IDLE = 0;
const WALK = 1;
const ATTACK = 2;
const GUARD = 3;
const HIT = 4;
const JUMP = 5;
const KO = 6;
const WIN = 7;

interface Fighter {
  sheets: { right: HTMLImageElement; left: HTMLImageElement };
  x: number;
  to: number;
  right: boolean;
  move: number;
  since: number;
}

const sheet = (name: string) => {
  const img = new Image();
  img.src = `/biip/duelo/${name}.png`;
  return img;
};

export function Duel() {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current!;
    const page = canvas.closest("main")!;
    const ctx = canvas.getContext("2d")!;
    let w = 0;
    let scale = 2;
    const make = (name: string, x: number, right: boolean): Fighter => ({
      sheets: { right: sheet(`${name}-dir`), left: sheet(`${name}-esq`) },
      x,
      to: x,
      right,
      move: IDLE,
      since: 0,
    });
    const fit = () => {
      scale = page.clientHeight >= 980 ? 3 : 2;
      w = canvas.width = Math.ceil(page.clientWidth / scale);
      canvas.height = LANE;
      canvas.style.height = `${LANE * scale}px`;
      ctx.imageSmoothingEnabled = false;
    };
    fit();
    const a = make("espadachim", w * 0.1, true);
    const b = make("lanceiro", w * 0.9, false);
    const both = [a, b];
    let script: [number, number][] = [];
    let beat = -1;
    let beatAt = 0;
    let state: "rest" | "walk" | "fight" = "rest";
    let wake = performance.now() + 2500;
    const sparks: { x: number; y: number; at: number }[] = [];

    const act = (f: Fighter, move: number, now: number) => {
      f.move = move;
      f.since = now;
    };
    const plan = (): [number, number][] => {
      const rounds = Array.from({ length: 3 + Math.floor(Math.random() * 3) }, (): [number, number] => {
        const answer = [GUARD, HIT, GUARD, JUMP][Math.floor(Math.random() * 4)]!;
        return Math.random() < 0.5 ? [ATTACK, answer] : [answer, ATTACK];
      });
      return Math.random() < 0.5
        ? [...rounds, [ATTACK, KO], [WIN, KO], [WIN, KO], [IDLE, IDLE]]
        : [...rounds, [KO, ATTACK], [KO, WIN], [KO, WIN], [IDLE, IDLE]];
    };
    const meet = (at: number, now: number) => {
      const mid = Math.max(50, Math.min(w - 50, at));
      const [left, right] = a.x <= b.x ? [a, b] : [b, a];
      left.to = mid - 21;
      right.to = mid + 21;
      both.forEach((f) => act(f, WALK, now));
      state = "walk";
    };

    const step = (now: number, dt: number) => {
      if (state === "rest" && now > wake) meet(w * (Math.random() < 0.5 ? 0.22 : 0.78), now);
      if (state === "walk") {
        for (const f of both) {
          const gap = f.to - f.x;
          if (Math.abs(gap) < 1) {
            if (f.move === WALK) act(f, IDLE, now);
            continue;
          }
          if (f.move !== WALK) act(f, WALK, now);
          f.right = gap > 0;
          f.x += Math.sign(gap) * Math.min(Math.abs(gap), SPEED * dt);
        }
        if (both.every((f) => Math.abs(f.to - f.x) < 1)) {
          const facing = Math.abs(a.x - b.x) < 60;
          a.right = a.x < b.x;
          b.right = !a.right;
          state = facing ? "fight" : "rest";
          script = plan();
          beat = -1;
          beatAt = 0;
          wake = now + 5000 + Math.random() * 5000;
        }
      }
      if (state === "fight" && now - beatAt > TICK * 8) {
        beat++;
        beatAt = now;
        const moves = script[beat];
        if (!moves) {
          a.to = w * (0.06 + Math.random() * 0.2);
          b.to = w * (0.74 + Math.random() * 0.2);
          state = "walk";
          return;
        }
        const before = script[beat - 1];
        both.forEach((f, i) => {
          const move = moves[i]!;
          if (before && before[i] === move && (move === KO || move === WIN)) return;
          act(f, move, now);
        });
        if (moves.includes(ATTACK)) sparks.push({ x: (a.x + b.x) / 2, y: 30, at: now + TICK * 4 });
      }
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, LANE);
      for (const f of both) {
        const n = Math.floor((now - f.since) / TICK);
        const frame = f.move === KO ? Math.min(7, n) : n % 8;
        const x = Math.round(f.x);
        ctx.fillStyle = "rgb(20 8 20 / 0.35)";
        ctx.fillRect(x - 12, 53, 24, 2);
        ctx.fillRect(x - 9, 55, 18, 1);
        ctx.drawImage(f.right ? f.sheets.right : f.sheets.left, frame * FW, f.move * FH, FW, FH, x - (f.right ? 26 : 38), 12, FW, FH);
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]!;
        const k = (now - s.at) / 260;
        if (k > 1) sparks.splice(i, 1);
        if (k < 0 || k > 1) continue;
        ctx.fillStyle = k < 0.5 ? "#fff6c9" : "#ffb347";
        for (let j = 0; j < 8; j++) {
          const r = 2 + k * 11;
          ctx.fillRect(Math.round(s.x + Math.cos(j * 0.785) * r), Math.round(s.y + Math.sin(j * 0.785) * r), 2, 2);
        }
      }
    };

    const call = (e: MouseEvent) => {
      if ((e.target as Element).closest("button, a, dialog, input")) return;
      const box = page.getBoundingClientRect();
      if (e.clientY - box.top < box.height * 0.78) return;
      if (state !== "fight") meet((e.clientX - box.left) / scale, performance.now());
    };
    page.addEventListener("click", call);
    const watch = new ResizeObserver(() => {
      fit();
      for (const f of both) {
        f.x = Math.min(f.x, w - 20);
        f.to = Math.min(f.to, w - 20);
      }
    });
    watch.observe(page);

    let last = performance.now();
    let frame = requestAnimationFrame(function loop(now) {
      frame = requestAnimationFrame(loop);
      if (now - last < 32) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!still) step(now, dt);
      draw(still ? 0 : now);
    });
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      page.removeEventListener("click", call);
    };
  }, [still]);

  return (
    <canvas ref={ref} aria-hidden className="pointer-events-none absolute bottom-0 left-0 w-full" style={{ imageRendering: "pixelated" }} />
  );
}
