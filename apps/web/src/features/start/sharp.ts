const MOST = 3;

export const density = () => Math.min(2, window.devicePixelRatio || 1);

export function sharp(
  canvas: HTMLCanvasElement,
  source: HTMLImageElement | HTMLCanvasElement,
  width: number,
  height: number,
  cover = false,
) {
  const iw = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const ih = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  if (!iw || !ih || !width || !height) return;
  const w = Math.round(width * density());
  const h = Math.round(height * density());
  const sx = cover ? Math.max(w / iw, h / ih) : w / iw;
  const sy = cover ? sx : h / ih;
  const cw = Math.min(iw, Math.ceil(w / sx) + 2);
  const ch = Math.min(ih, Math.ceil(h / sy) + 2);
  const cx = Math.floor((iw - cw) / 2);
  const cy = ih - ch;
  const k = Math.max(1, Math.min(MOST, Math.ceil(Math.max(sx, sy))));
  const big = document.createElement("canvas");
  big.width = cw * k;
  big.height = ch * k;
  const b = big.getContext("2d")!;
  b.imageSmoothingEnabled = false;
  b.drawImage(source, cx, cy, cw, ch, 0, 0, big.width, big.height);
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  const c = canvas.getContext("2d")!;
  c.clearRect(0, 0, w, h);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  c.drawImage(big, (w - iw * sx) / 2 + cx * sx, h - ch * sy, cw * sx, ch * sy);
}
