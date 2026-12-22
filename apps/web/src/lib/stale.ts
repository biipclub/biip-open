// Depois de um deploy, abas abertas ainda apontam pros chunks do build anterior (Landing-xxxx.js).
// Eles somem e o fallback de SPA devolve HTML no lugar → "Failed to fetch dynamically imported module".
// A saída é recarregar pra pegar o index.html novo — uma vez só por minuto, pra não entrar em loop.

const KEY = "biip:stale-reload";

export const isStaleChunk = (error: unknown) =>
  /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(
    String((error as Error)?.message ?? error),
  );

/** Recarrega a página se não recarregou por isso no último minuto. Devolve se recarregou. */
export function reloadForNewBuild(): boolean {
  const last = Number(sessionStorage.getItem(KEY) ?? 0);
  if (Date.now() - last < 60_000) return false;
  sessionStorage.setItem(KEY, String(Date.now()));
  location.reload();
  return true;
}

/** O Vite avisa quando um chunk não carrega: recarrega antes do erro chegar na tela. */
export function watchStaleChunks() {
  window.addEventListener("vite:preloadError", (e) => {
    if (reloadForNewBuild()) e.preventDefault();
  });
}
