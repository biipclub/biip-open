import { density } from "./sharp";
import { tileOf, type Skinned } from "./skin";

const ART = 7;
const PX = 3;
const OUT = 4;
const REST = 70;

const made = new Map<string, Promise<string>>();
const state = new WeakMap<Element, { key: string; at: number; timer: number }>();
let sizes: ResizeObserver | null = null;

function compose(source: HTMLCanvasElement, w: number, h: number) {
  const d = density();
  const dw = Math.round((w + OUT * 2) * d);
  const dh = Math.round((h + OUT * 2) * d);
  const cut = ART * (source.width / 26);
  const edge = ART * PX * d;
  const c = Math.round(Math.min(edge, dw / 2, dh / 2));
  const canvas = Object.assign(document.createElement("canvas"), { width: dw, height: dh });
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  const sx = [0, cut, source.width - cut, source.width];
  const sy = [0, cut, source.height - cut, source.height];
  const tx = [0, c, dw - c, dw];
  const ty = [0, c, dh - c, dh];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      const tw = tx[i + 1]! - tx[i]!;
      const th = ty[j + 1]! - ty[j]!;
      if (tw <= 0 || th <= 0) continue;
      const sw = Math.max(1, sx[i + 1]! - sx[i]!);
      const sh = Math.max(1, sy[j + 1]! - sy[j]!);
      ctx.drawImage(source, Math.min(sx[i]!, source.width - sw), Math.min(sy[j]!, source.height - sh), sw, sh, tx[i]!, ty[j]!, tw, th);
    }
  return canvas.toDataURL();
}

function image(kind: Skinned, w: number, h: number) {
  const key = `${document.documentElement.dataset.skin}|${kind}|${w}|${h}|${density()}`;
  let job = made.get(key);
  if (!job) {
    if (made.size > 500) made.clear();
    const url = compose(tileOf(kind), w, h);
    const img = new Image();
    img.src = url;
    job = img.decode().then(
      () => url,
      () => url,
    );
    made.set(key, job);
  }
  return { key, job };
}

function dress(el: HTMLElement, now = false) {
  const kind = /\bskin-(plain|main|gold|danger|option|plate|field|paper|ribbon)\b/.exec(el.className)?.[1] as Skinned | undefined;
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  if (!kind || !w || !h) return;
  const was = state.get(el) ?? { key: "", at: 0, timer: 0 };
  state.set(el, was);
  clearTimeout(was.timer);
  const time = performance.now();
  if (!now && was.key && time - was.at < REST) {
    was.timer = window.setTimeout(() => dress(el, true), REST);
    return;
  }
  const { key, job } = image(kind, w, h);
  was.at = time;
  if (key === was.key) return;
  was.key = key;
  void job.then((url) => {
    if (was.key === key) el.style.borderImage = `url("${url}") 0 fill / 0 / ${OUT}px stretch`;
  });
}

const each = (root: ParentNode, run: (el: HTMLElement) => void) => root.querySelectorAll<HTMLElement>(".skin").forEach(run);

export function dressAll() {
  each(document, (el) => dress(el, true));
}

export function watchSkins() {
  sizes = new ResizeObserver((list) => list.forEach((e) => dress(e.target as HTMLElement)));
  const meet = (el: HTMLElement) => {
    sizes!.observe(el);
    dress(el, true);
  };
  const tree = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "attributes") {
        const el = m.target as HTMLElement;
        if (el.classList.contains("skin")) meet(el);
        continue;
      }
      m.addedNodes.forEach((n) => {
        if (!(n instanceof HTMLElement)) return;
        if (n.classList.contains("skin")) meet(n);
        each(n, meet);
      });
    }
  });
  tree.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  each(document, meet);
  window.addEventListener("resize", dressAll);
  return () => {
    tree.disconnect();
    sizes?.disconnect();
    window.removeEventListener("resize", dressAll);
  };
}
