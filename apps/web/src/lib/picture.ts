const WIDE = 1600;
const KINDS = new Set(["image/webp", "image/jpeg", "image/png", "image/gif"]);

const blob = (canvas: HTMLCanvasElement, type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.86));

export async function fit(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("isso não é uma imagem");
  if (file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) {
    if (KINDS.has(file.type)) return file;
    throw new Error("não consegui ler essa imagem");
  }
  const k = Math.min(1, WIDE / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const out = await blob(canvas, "image/webp");
  const small = out?.type === "image/webp" ? out : await blob(canvas, "image/jpeg");
  if (!small) return file;
  return small.size < file.size || !KINDS.has(file.type) ? small : file;
}
