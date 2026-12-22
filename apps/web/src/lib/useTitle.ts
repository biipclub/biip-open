import { useEffect } from "react";

/** Nome da aba do navegador enquanto a página está aberta; ao sair, volta o de antes. */
export function useTitle(title: string) {
  useEffect(() => {
    const before = document.title;
    document.title = `${title} | biip.club`;
    return () => {
      document.title = before;
    };
  }, [title]);
}
