import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { Recording } from "@connect/shared";
import { Item, Pipes } from "../../components/Hn";
import { day, duration, plural, time, weekdayOf } from "../../lib/format";

export const recordedAt = (r: Recording) => `${weekdayOf(r.startedAt)}, ${day(r.startedAt)} às ${time(r.startedAt)}`;

/** Uma gravação na lista. `children` são ações a mais, no fim da linha cinza. */
export function RecordingItem({ recording: r, n, children }: { recording: Recording; n: number; children?: ReactNode }) {
  return (
    <Item
      n={n}
      aside={r.playable ? "vídeo" : "só o resumo"}
      link={(arrow) => (
        <Link to="/gravacoes/$id" params={{ id: r.id }} className="hover:underline">
          {arrow}
          {r.title}
        </Link>
      )}
    >
      <Pipes>
        <span>gravado {recordedAt(r)}</span>
        {r.duration > 0 && <span>{duration(r.duration)}</span>}
        {r.people.length > 0 && <span>{plural(r.people.length, "pessoa", "pessoas")}</span>}
        {children}
      </Pipes>
    </Item>
  );
}
