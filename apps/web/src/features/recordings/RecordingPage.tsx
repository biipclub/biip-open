import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { CheckCircle, ListChecks, PencilSimple } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { watches, type Recap, type Recording } from "@connect/shared";
import { clockTime, day, duration, weekdayOf } from "../../lib/format";
import { recordingQuery, useMe, useDropRecording, useOwns, useRenameRecording } from "../../lib/queries";
import { Avatar } from "../../components/Avatar";
import { Button } from "../../components/Button";
import { ConfirmButton } from "../../components/ConfirmButton";
import { Input } from "../../components/Field";
import { notify } from "../../components/Island";
import { Sheet } from "../../components/Sheet";
import { Character } from "../../components/Character";
import { Chip, Section } from "../../components/Page";
import { Segmented } from "../../components/Segmented";
import { ArenaPage } from "../../app/ArenaPage";
import { KIND } from "../home/kinds";
import { PIXEL_FONT } from "../start/pixel";
import { lineAt, Player } from "./Player";

const BACK = { href: "/gravacoes", label: "Gravações" };

type Pane = "capitulos" | "transcricao";

function RecapView({ recap }: { recap: Recap }) {
  return (
    <div className="grid gap-8">
      <Section title="Resumo" action={<span className="text-[12px] text-faint">automático</span>}>
        <p className="text-[15.5px] leading-relaxed text-pretty">{recap.summary}</p>
        {recap.topics.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {recap.topics.map((t) => (
              <Chip key={t}>{t}</Chip>
            ))}
          </div>
        )}
      </Section>

      {recap.highlights.length > 0 && (
        <Section title="Destaques">
          <ul className="grid gap-2">
            {recap.highlights.map((h) => (
              <li key={h} className="flex gap-3 text-[14.5px] leading-snug">
                <i className="mt-[7px] size-1.5 shrink-0 rounded-full bg-accent" />
                {h}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {(recap.decisions.length > 0 || recap.actions.length > 0) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {recap.decisions.length > 0 && (
            <div className="grid content-start gap-3 card p-4">
              <b className="flex items-center gap-2 text-[14px] font-semibold">
                <CheckCircle className="size-4 text-live" /> Decidido
              </b>
              <ul className="grid gap-2">
                {recap.decisions.map((d) => (
                  <li key={d} className="text-[13.5px] leading-snug text-mute">
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {recap.actions.length > 0 && (
            <div className="grid content-start gap-3 card p-4">
              <b className="flex items-center gap-2 text-[14px] font-semibold">
                <ListChecks className="size-4 text-accent-ink" /> Próximos passos
              </b>
              <ul className="grid gap-2">
                {recap.actions.map((a) => (
                  <li key={a.who + a.what} className="text-[13.5px] leading-snug">
                    <b className="font-semibold">{a.who}</b> <span className="text-mute">{a.what}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {recap.feedback.length > 0 && (
        <Section title="O que cada pitch ouviu">
          <div className="grid gap-2.5 sm:grid-cols-2">
            {recap.feedback.map((f) => (
              <div key={f.projectId} className="grid content-start gap-2.5 card p-4">
                <span className="grid leading-tight">
                  <b className="text-[14.5px] font-semibold">{f.project}</b>
                  <span className="text-[12.5px] text-mute">{f.presenter}</span>
                </span>
                <ul className="grid gap-1.5">
                  {f.points.map((pt) => (
                    <li key={pt} className="flex gap-2.5 text-[13.5px] leading-snug">
                      <i className="mt-[7px] size-1.5 shrink-0 rounded-full bg-accent" />
                      {pt}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

function OwnerTools({ recording }: { recording: Recording }) {
  const owns = useOwns(recording.byId);
  const rename = useRenameRecording();
  const drop = useDropRecording();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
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
    <div className="flex items-center gap-2">
      <Button size="sm" icon={PencilSimple} onClick={() => (setTitle(recording.title), setEditing(true))}>
        Renomear
      </Button>
      <ConfirmButton
        busy={drop.isPending}
        onConfirm={() =>
          drop.mutate(recording.id, {
            onSuccess: () => {
              notify("gravação apagada", "ok");
              navigate({ to: "/gravacoes" });
            },
          })
        }
      >
        Apagar
      </ConfirmButton>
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
    </div>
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
      <ArenaPage back={BACK}>
        <p className="mx-auto max-w-[440px] bg-chrome-fill px-8 py-8 text-center text-[16px] font-medium pixel-frame">
          Essa gravação não existe mais.
        </p>
      </ArenaPage>
    );

  if (!d) return <ArenaPage back={BACK}>{null}</ArenaPage>;

  const { recording, transcript, recap } = d;
  const chapterNow = [...recording.chapters].reverse().find((c) => c.at <= time);

  return (
    <ArenaPage back={BACK}>
      <div className="grid gap-8 bg-chrome p-5 pixel-frame sm:p-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid gap-1.5">
            <span className="text-[13px] text-mute">
              {KIND[recording.kind]} · {weekdayOf(recording.startedAt)}, {day(recording.startedAt)} · {duration(recording.duration)}
            </span>
            <h1 className="text-[38px] leading-[0.95] sm:text-[54px]" style={{ fontFamily: PIXEL_FONT }}>
              {recording.title}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!recording.videoUrl && <Chip>só resumo · vídeo indisponível</Chip>}
            <OwnerTools recording={recording} />
          </div>
        </header>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="grid content-start gap-10">
            <Player recording={recording} transcript={transcript} time={time} onTime={setTime} seek={seek} />
            {recap ? (
              <RecapView recap={recap} />
            ) : (
              <div className="card">
                <div className="grid justify-items-center gap-3 px-6 pt-8 pb-10 text-center">
                  <Character
                    outfit={{ head: "oculos", clothes: "toga", hand: "pena" }}
                    clay="mustard"
                    className="breathe w-32 [image-rendering:pixelated]"
                  />
                  <p className="pix text-[28px] leading-none">O resumo está saindo</p>
                  <p className="text-[14px] text-mute">Leva uns minutos depois que a sala fecha.</p>
                </div>
              </div>
            )}
          </div>

          <aside className="lg:sticky lg:top-6 lg:self-start">
            <div className="grid gap-3 card p-3">
              <Segmented
                size="sm"
                label="painel"
                className="w-full"
                value={pane}
                onChange={setPane}
                options={[
                  { value: "capitulos", label: "Capítulos" },
                  { value: "transcricao", label: "Transcrição" },
                ]}
              />
              <div ref={list} className="grid max-h-[min(62vh,560px)] gap-0.5 overflow-y-auto">
                {pane === "capitulos" && !recording.chapters.length ? (
                  <p className="px-2.5 py-6 text-center text-[14px] text-mute">Sem capítulos nessa gravação.</p>
                ) : pane === "capitulos" ? (
                  recording.chapters.map((c) => {
                    const on = chapterNow === c;
                    return (
                      <button
                        key={c.at}
                        onClick={() => go(c.at)}
                        className={`flex press items-center gap-3 rounded-[14px] px-2.5 py-2 text-left transition-colors ${on ? "bg-accent-soft" : "hover:bg-fill"}`}
                      >
                        <span className={`w-12 shrink-0 text-[12px] tabular ${on ? "font-semibold text-accent-ink" : "text-mute"}`}>
                          {clockTime(c.at)}
                        </span>
                        {c.presenter && <Avatar user={c.presenter} size="xs" />}
                        <span className="grid min-w-0 leading-tight">
                          <b className="truncate text-[13.5px] font-semibold">{c.title}</b>
                          {c.presenter && <span className="truncate text-[12px] text-mute">{c.presenter.name}</span>}
                        </span>
                      </button>
                    );
                  })
                ) : transcript.length ? (
                  transcript.map((l) => {
                    const on = current === l;
                    return (
                      <button
                        key={l.at}
                        data-at={l.at}
                        onClick={() => go(l.at)}
                        className={`grid press gap-1 rounded-[14px] px-2.5 py-2 text-left transition-colors ${on ? "bg-accent-soft" : "hover:bg-fill"}`}
                      >
                        <span className="flex items-center gap-2 text-[12px] text-mute">
                          <Avatar user={l.who} size="xs" />
                          <b className="font-semibold text-text">{l.who.name.split(" ")[0]}</b>
                          <span className="tabular">{clockTime(l.at)}</span>
                        </span>
                        <span className={`text-[13.5px] leading-snug ${on ? "" : "text-mute"}`}>{l.text}</span>
                      </button>
                    );
                  })
                ) : (
                  <p className="px-2.5 py-6 text-center text-[13px] text-mute">Sem transcrição dessa vez.</p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </ArenaPage>
  );
}
