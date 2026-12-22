export type Put = (x: number, y: number, w: number, h: number, color: string) => void;

export const TAU = Math.PI * 2;
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);

export const frac = (n: number) => n - Math.floor(n);
export const rnd = (i: number) => frac(Math.sin(i * 73.459 + 7) * 47113.4);
export const ease = (k: number) => k * k * (3 - 2 * k);

export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];

export const alpha = (hex: string, a: number) =>
  `${hex}${Math.round(Math.max(0, Math.min(1, a)) * 255)
    .toString(16)
    .padStart(2, "0")}`;

export function disc(put: Put, cx: number, cy: number, radius: number, color: string, step = 1) {
  for (let y = -radius; y <= radius; y += step) {
    const half = Math.sqrt(Math.max(0, radius * radius - y * y));
    if (half > 0.5) put(cx - half, cy + y, half * 2, step, color);
  }
}

export const pixelFor = (width: number, height: number) => Math.max(2, Math.round(Math.min(height / 230, width / 130)));
