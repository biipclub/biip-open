import { Check, PresentationChart, X } from "@phosphor-icons/react";
import { handQueue, type ClientMessage, type Peer, type PublicUser, type RoomState } from "@connect/shared";
import type { ReactNode } from "react";
import { Avatar } from "../../components/Avatar";
import { RoundButton } from "../../components/Button";

/** As duas filas da call: quem quer perguntar e quem quer apresentar. Quem modera chama e tira daqui. */
export function Queues({ state, peers, host, send }: { state: RoomState; peers: Peer[]; host: boolean; send: (m: ClientMessage) => void }) {
  const here = new Set(peers.map((p) => p.user.id));
  const { lineup } = state;
  return (
    <div className="grid gap-5">
      <Queue title="Perguntas" empty="Ninguém quer perguntar agora.">
        {handQueue(peers, state.handOrder).map((p, i) => (
          <Row key={p.id} n={i + 1} user={p.user}>
            {host && (
              <RoundButton
                size="sm"
                icon={Check}
                tone="primary"
                label={`já perguntou: ${p.user.name}`}
                onClick={() => send({ t: "lower", peerId: p.id })}
              />
            )}
          </Row>
        ))}
      </Queue>
      <Queue title="Apresentações" empty="Ninguém na fila do palco.">
        {lineup.map((l, i) => (
          <Row key={l.user.id} n={i + 1} user={l.user} note={here.has(l.user.id) ? l.project?.name : "fora da call"}>
            {host && (
              <>
                <RoundButton
                  size="sm"
                  icon={PresentationChart}
                  tone="primary"
                  label={`chamar pro palco: ${l.user.name}`}
                  onClick={() => send({ t: "present:start", userId: l.user.id, seconds: 300 })}
                />
                <RoundButton
                  size="sm"
                  icon={X}
                  tone="secondary"
                  label={`tirar da fila: ${l.user.name}`}
                  onClick={() => send({ t: "lineup:set", userIds: lineup.filter((o) => o !== l).map((o) => o.user.id) })}
                />
              </>
            )}
          </Row>
        ))}
      </Queue>
    </div>
  );
}

function Queue({ title, empty, children }: { title: string; empty: string; children: ReactNode[] }) {
  return (
    <section className="grid gap-2">
      <h3 className="flex items-baseline justify-between text-[14px] font-semibold">
        {title}
        <span className="text-mute tabular">{children.length}</span>
      </h3>
      {children.length ? <ol className="grid gap-1.5">{children}</ol> : <p className="text-[13.5px] text-mute">{empty}</p>}
    </section>
  );
}

function Row({ n, user, note, children }: { n: number; user: PublicUser; note?: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2.5 rounded-[14px] bg-fill px-2.5 py-2">
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-[12.5px] font-bold text-on-accent tabular">
        {n}
      </span>
      <Avatar user={user} size="sm" />
      <span className="grid min-w-0 flex-1 leading-tight">
        <b className="truncate text-[14px] font-semibold">{user.name}</b>
        {note && <span className="truncate text-[12px] text-mute">{note}</span>}
      </span>
      {children}
    </li>
  );
}
