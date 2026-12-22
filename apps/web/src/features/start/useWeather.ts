import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { platformQuery } from "../../lib/queries";
import { saveWeather, savedWeather, WEATHERS } from "./weather";

/** O último clima geral visto neste navegador: a cena já abre com ele, sem piscar outro céu antes. */
const LAST = "clima-geral";
/** Qual era o clima geral quando a pessoa trocou o dela. */
const OVER = "clima-sobre";

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Sem armazenamento a escolha vale só nesta visita.
  }
}

/** O clima da cena: o do admin pra todo mundo, até a pessoa trocar o dela. Quando o admin muda de novo, volta a valer o dele. */
export function useWeather() {
  const { data } = useQuery(platformQuery);
  const [at, setAt] = useState(savedWeather);
  const [last] = useState(() => read(LAST));
  const [over, setOver] = useState(() => read(OVER));
  const general = (data ? data.weather : last) ?? "";
  const index = over === general ? -1 : WEATHERS.findIndex((w) => w.id === general);
  const now = index < 0 ? at : index;

  useEffect(() => {
    if (data) write(LAST, data.weather ?? "");
  }, [data]);

  return {
    weather: WEATHERS[now]!,
    change: () => {
      const next = (now + 1) % WEATHERS.length;
      setAt(next);
      saveWeather(next);
      setOver(general);
      write(OVER, general);
    },
  };
}
