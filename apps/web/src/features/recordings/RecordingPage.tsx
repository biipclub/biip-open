import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { watches, type Recap, type Recording } from "@connect/shared";
import { clockTime, duration } from "../../lib/format";
import { recordingQuery, useMe, useDropRecording, useOwns, useRenameRecording } from "../../lib/queries";
import { Button } from "../../components/Button";
import { Input } from "../../components/Field";
import { HnPage, Pipes, TextButton } from "../../components/Hn";
import { notify } from "../../components/Island";
import { Sheet } from "../../components/Sheet";
import { KIND } from "../home/kinds";
import { lineAt, Player } from "./Player";
import { recordedAt } from "./RecordingItem";

type Pane = "capitulos" | "transcricao";

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-1.5">
      <h2 className="text-[13px] font-bold">{title}</h2>
      {children}
    </section>
  );
}

const Bullets = ({ items }: { items: string[] }) => (
  <ul className="grid list-disc gap-1 pl-5">
    {items.map((text) => (
      <li key={text}>{text}</li>
    ))}
  </ul>
);

function RecapView({ recap }: { recap: Recap }) {
  return (
    <div className="grid max-w-[80ch] gap-5 text-[13px] leading-normal">
      <Block title="Resumo automático">
        <p>{recap.summary}</p>
        {recap.topics.length > 0 && <p className="text-[11px] text-mute">Assuntos: {recap.topics.join(", ")}</p>}
      </Block>
      {recap.highlights.length > 0 && (
        <Block title="Destaques">
          <Bullets items={recap.highlights} />
        </Block>
      )}
      {recap.decisions.length > 0 && (
        <Block title="Decidido">
          <Bullets items={recap.decisions} />
        </Block>
      )}
      {recap.actions.length > 0 && (
        <Block title="Próximos passos">
          <Bullets items={recap.actions.map((a) => `${a.who}: ${a.what}`)} />
        </Block>
      )}
      {recap.feedback.map((f) => (
        <Block key={f.projectId} title={`O que ${f.project} ouviu, de ${f.presenter}`}>
          <Bullets items={f.points} />
        </Block>
      ))}
    </div>
  );
}

function OwnerTools({ recording }: { recording: Recording }) {
  const owns = useOwns(recording.byId);
  const rename = useRenameRecording();
  const drop = useDropRecording();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [sure, setSure] = useState(false);
  const [title, setTitle] = useState(recording.title);
  if (!owns) return null;
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    rename.mutate(
      { id: recording.id, title },
      { onSuccess: () => setEditing(false), onError: () => notify("não deu pra renomear agora", "warn") },
    );
  };
  return (
    <>
      <span aria-hidden> | </span>
      <TextButton onClick={() => (setTitle(recording.title), setEditing(true))}>renomear</TextButton>
      <span aria-hidden> | </span>
      <TextButton
        disabled={drop.isPending}
        className={sure ? "font-bold text-danger" : ""}
        onBlur={() => setSure(false)}
        onClick={() =>
          sure
            ? drop.mutate(recording.id, {
                onSuccess: () => {
                  notify("gravação apagada", "ok");
                  navigate({ to: "/gravacoes" });
                },
              })
            : setSure(true)
        }
      >
        {sure ? "apagar mesmo?" : "apagar"}
      </TextButton>
      <Sheet open={editing} onClose={() => setEditing(false)} title="Renomear gravação" width={460}>
        <form onSubmit={save} className="grid gap-4">
          <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value.slice(0, 80))} aria-label="nome da gravação" />
          <div className="flex justify-end gap-2">
            <Button type="button" tone="plain" onClick={() => setEditing(false)}>
              Cancelar
            </Button>
            <Button tone="primary" busy={rename.isPending} disabled={title.trim().length < 2}>
              Salvar
            </Button>
          </div>
        </form>
      </Sheet>
    </>
  );
}

export function RecordingPage() {
  const { id } = useParams({ strict: false }) as { id: string };
  const search = useSearch({ strict: false }) as { t?: number | string };
  const subscribed = watches(useMe());
  const detail = useQuery({ ...recordingQuery(id), enabled: subscribed });
  const start = Number(search.t) || 0;
  const [time, setTime] = useState(start);
  const [seek, setSeek] = useState({ at: start, n: 0 });
  const [pane, setPane] = useState<Pane>("capitulos");
  const list = useRef<HTMLDivElement>(null);
  const go = (at: number) => setSeek((s) => ({ at, n: s.n + 1 }));

  const d = detail.data;
  const current = d ? lineAt(d.transcript, time) : null;

  useEffect(() => {
    if (pane !== "transcricao" || !current) return;
    list.current?.querySelector(`[data-at="${current.at}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [current, pane]);

  if (detail.isError)
    return (
      <HnPage title="Gravações">
        <p className="text-[14px]">Essa gravação não existe mais.</p>
      </HnPage>
    );

  if (!d) return <HnPage title="Gravações">{null}</HnPage>;

  const { recording, transcript, recap } = d;
  const chapterNow = [...recording.chapters].reverse().find((c) => c.at <= time);
  const tab = (id: Pane, label: string) => (
    <TextButton aria-pressed={pane === id} onClick={() => setPane(id)} className={pane === id ? "font-bold" : ""}>
      {label}
    </TextButton>
  );

  return (
    <HnPage title={recording.title}>
      <div className="grid gap-5 px-1">
        <header>
          <h1 className="text-[15px] wrap-anywhere">{recording.title}</h1>
          <p className="text-[11px] text-mute">
            <Pipes>
              <span>{KIND[recording.kind]}</span>
              <span>gravado {recordedAt(recording)}</span>
              <span>{duration(recording.duration)}</span>
              {!recording.videoUrl && <span>vídeo indisponível</span>}
            </Pipes>
            <OwnerTools recording={recording} />
          </p>
        </header>
        <div className="max-w-[900px]">
          <Player recording={recording} transcript={transcript} time={time} onTime={setTime} seek={seek} />
        </div>
        {recap ? (
          <RecapView recap={recap} />
        ) : (
          <p className="text-[13px] text-mute">O resumo está saindo. Leva uns minutos depois que a sala fecha.</p>
        )}
        <section className="grid gap-3">
          <div className="border-t border-line pt-3 text-[13px]">
            <Pipes>
              {tab("capitulos", "capítulos")}
              {tab("transcricao", "transcrição")}
            </Pipes>
          </div>
          <div ref={list} className="max-h-[70vh] max-w-[80ch] overflow-y-auto">
            {pane === "capitulos" ? (
              recording.chapters.length ? (
                <ul className="grid gap-1.5">
                  {recording.chapters.map((c) => (
                    <li key={c.at}>
                      <button
                        type="button"
                        onClick={() => go(c.at)}
                        className={`text-left text-[13px] hover:underline ${chapterNow === c ? "font-bold" : ""}`}
                      >
                        <span className="text-accent-ink tabular">{clockTime(c.at)}</span> {c.title}
                        {c.presenter && <span className="text-[11px] font-normal text-mute"> por {c.presenter.name}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13px] text-mute">Sem capítulos dessa vez.</p>
              )
            ) : transcript.length ? (
              <ul className="grid gap-3">
                {transcript.map((l) => (
                  <li key={l.at} data-at={l.at} className={current === l ? "bg-accent-soft" : ""}>
                    <p className="text-[11px] text-mute">
                      {l.who.name}{" "}
                      <TextButton onClick={() => go(l.at)} className="tabular">
                        {clockTime(l.at)}
                      </TextButton>
                    </p>
                    <p className="text-[12px] leading-normal">{l.text}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-mute">Sem transcrição dessa vez.</p>
            )}
          </div>
        </section>
      </div>
    </HnPage>
  );
}
