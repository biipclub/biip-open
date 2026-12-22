const INK = "#1c0810";
const STEP = 6;
const RISE_MS = 520;
const DIVE_MS = 820;
const CLOSE_AFTER_MS = 330;
const CLOSE_MS = DIVE_MS - CLOSE_AFTER_MS;
const OPEN_MS = 480;

function tween(ms: number, delay: number, draw: (k: number) => void) {
  return new Promise<void>((done) => {
    const began = performance.now() + delay;
    const tick = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - began) / ms));
      draw(k);
      if (k < 1) requestAnimationFrame(tick);
      else done();
    };
    requestAnimationFrame(tick);
  });
}

function iris() {
  const canvas = document.createElement("canvas");
  const w = (canvas.width = Math.ceil(innerWidth / STEP));
  const h = (canvas.height = Math.ceil(innerHeight / STEP));
  canvas.ariaHidden = "true";
  canvas.style.cssText = `position:fixed;top:0;left:0;z-index:9999;width:${w * STEP}px;height:${h * STEP}px;image-rendering:pixelated`;
  document.body.append(canvas);
  const ctx = canvas.getContext("2d")!;
  const full = Math.hypot(w, h) / 2 + 1;
  return {
    hole(size: number) {
      const r = full * size;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = INK;
      for (let y = 0; y < h; y++) {
        const dy = y + 0.5 - h / 2;
        const half = r > Math.abs(dy) ? Math.round(Math.sqrt(r * r - dy * dy)) : 0;
        const left = Math.max(0, Math.round(w / 2) - half);
        ctx.fillRect(0, y, left, 1);
        ctx.fillRect(Math.round(w / 2) + half, y, w, 1);
      }
    },
    remove: () => canvas.remove(),
  };
}

interface Stage {
  scene: HTMLElement;
  props: HTMLElement[];
  ready: Promise<unknown>;
  go: () => Promise<unknown>;
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export async function throughIris(go: () => Promise<unknown>, ready: Promise<unknown> = Promise.resolve(), closeAfter = 0) {
  if (calm()) return void (await go());
  const curtain = iris();
  try {
    await Promise.all([ready, tween(CLOSE_MS, closeAfter, (k) => curtain.hole((1 - k) ** 1.5))]);
    await go();
    await tween(OPEN_MS, 40, (k) => curtain.hole(k ** 1.8));
  } finally {
    curtain.remove();
  }
}

export async function enterArena({ scene, props, ready, go }: Stage) {
  if (!calm()) {
    for (const el of props)
      el.animate([{ translate: "0 0" }, { translate: "0 14px", offset: 0.25 }, { translate: "0 -110vh" }], {
        duration: RISE_MS,
        easing: "cubic-bezier(0.5, 0, 0.8, 0.4)",
        fill: "forwards",
      });
    const [across, door] = getComputedStyle(scene).transformOrigin.split(" ").map(parseFloat) as [number, number];
    scene.animate(
      [
        { scale: 1, translate: "0 0" },
        { scale: 9, translate: `${innerWidth / 2 - across}px ${innerHeight / 2 - door}px` },
      ],
      { duration: DIVE_MS, easing: "cubic-bezier(0.6, 0, 0.9, 0.5)", fill: "forwards" },
    );
  }
  await throughIris(go, ready, CLOSE_AFTER_MS);
}
