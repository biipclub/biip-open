import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import {
  ArrowsOutSimple,
  ShieldStar,
  ShareNetwork,
  ChatCircle,
  Microphone,
  MicrophoneSlash,
  PhoneX,
  PictureInPicture,
  SpeakerSlash,
  Users,
  VideoCamera,
  VideoCameraSlash,
  WifiSlash,
  X,
  CornersIn,
  CornersOut,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { unlockAudio, useAudioBlocked } from "../../lib/audio";
import { SPEAKING, useLevel } from "../../lib/level";
import { handQueue, hosts, toPublic, type ChatMessage, type Peer, type RoomState } from "@connect/shared";
import { clockTime, hm } from "../../lib/format";
import { keys, queryClient, roomQuery, useMe } from "../../lib/queries";
import { cue } from "../../lib/sound";
import { useMedia } from "../../lib/useMedia";
import { Avatar } from "../../components/Avatar";
import { Button, RoundButton } from "../../components/Button";
import { useNow } from "../../components/Clock";
import { Island, Notes, notify } from "../../components/Island";
import { Dome, useIslandNotch } from "../../app/Dome";
import { Rail, type Modals } from "../../app/Rail";
import { TopBar } from "../../app/TopBar";
import { setPrefs, usePrefs } from "../../lib/prefs";
import { WhatsApp } from "../home/WhatsApp";
import { Profile } from "../profile/Profile";
import { FocusBar, FocusIsland } from "./Focus";
import { Board } from "./Board";
import { joinCall, leaveCall } from "./active";
import { useFullscreen } from "../../lib/fullscreen";
import { Controls } from "./Controls";
import { startMedia, useMediaState, type Media, type MediaState } from "./media";
import { Pitch } from "./Pitch";
import { PollCard } from "./PollCard";
import { Reactions } from "./Reactions";
import { People, StagePanel } from "./Side";
import { KIND } from "../home/kinds";
import { LiveChat } from "./LiveChat";
import { PersonCardHost, showPerson } from "./PersonCard";
import { PAGE, Stage } from "./Stage";
import { DonateSheet, IslandPix, PixChip, PixTicket, SponsorSheet, SponsorSlot } from "./Pix";
import { FloatingChat } from "./FloatingChat";
import { useDeckSound } from "./Deck";
import { DeckOverlay, type Box } from "./DeckOverlay";
import { arrange } from "./order";
import { takeDraft } from "./draft";
import { useRoom } from "./store";
import { ScreenTile, Speakers, Tile, useHeld } from "./Tile";
import { useRecording } from "./useRecording";

const MIC_FAILURE = {
  denied: "O navegador bloqueou o microfone. Clica no cadeado ao lado do endereço, libera o microfone e tenta de novo.",
  busy: "Outro app está usando o microfone. Fecha o Zoom, Meet ou Discord e tenta de novo.",
  missing: "Nenhum microfone encontrado. Conecta um e tenta de novo.",
} as const;

export function Call({ roomId, mini }: { roomId: string; mini: boolean }) {
  const me = useMe()!;
  const navigate = useNavigate();
  const { data: room } = useQuery(roomQuery(roomId));
  const user = useMemo(() => toPublic(me), [me]);
  const wide = useMedia("(min-width: 1024px)");
  const railed = useMedia("(min-width: 768px)");
  const { navExpanded } = usePrefs();
  const [modal, setModal] = useState<Modals | null>(null);
  const { notch, dome, island, fit } = useIslandNotch([wide, railed, navExpanded, mini]);
  const [media, setMedia] = useState<Media | null>(null);
  const local = useMediaState(media);
  const { view, send, markRead } = useRoom(roomId, user, true);
  // O tema pode mudar ao vivo pelo painel da moderação.
  const title = view.state?.title ?? room?.title ?? "sala";
  const [sideOpen, setSideOpen] = useState(true);
  const [draft] = useState(() => takeDraft(roomId));
  const [page, setPage] = useState(0);
  const joinedAt = useRef(Date.now());
  const stage = useRef<HTMLElement>(null);
  const full = useFullscreen(stage);
  // Em tela cheia o painel lateral fica de fora: o chat vem junto, flutuando (dá pra esconder).
  const [floatChat, setFloatChat] = useState(true);
  const [donating, setDonating] = useState(false);
  const [sponsoring, setSponsoring] = useState(false);
  useDeckSound(view.state, view.pads, true);
  const now = useNow().getTime();

  const spokeAt = useRef<Map<string, number>>(new Map());
  const [spokeVer, bumpSpoke] = useReducer((n: number) => n + 1, 0);
  const markSpoke = useCallback((peerId: string) => {
    spokeAt.current.set(peerId, Date.now());
    bumpSpoke();
  }, []);
  // Pinados, depois quem fala/compartilha, depois câmera aberta, depois o resto — cada um parado no seu lugar (ver arrange).
  const pinned = view.state?.pinned;
  const order = useRef<string[]>([]);
  const peers = useMemo(() => {
    const ids = arrange(order.current, [...view.peers.values()], pinned ?? [], (id) => spokeAt.current.get(id) ?? 0);
    order.current = ids.filter((id) => !(pinned ?? []).includes(id));
    return ids.map((id) => view.peers.get(id)!);
  }, [view.peers, spokeVer, pinned]);
  const selfSpeaking = useHeld(useLevel(local?.mic ? local.micTrack : null) > SPEAKING);
  useEffect(() => {
    if (!selfSpeaking || !view.self) return;
    const self = view.self;
    markSpoke(self);
    const iv = setInterval(() => markSpoke(self), 2000);
    return () => clearInterval(iv);
  }, [selfSpeaking, view.self, markSpoke]);
  const self = view.self ? (view.peers.get(view.self) ?? null) : null;
  const state = view.state;
  const host = !!state && hosts(me, state);
  const desk = room?.kind === "cowork";
  const rec = useRecording({ roomId, eventId: room?.eventId ?? null, kind: room?.kind ?? "livre", title, view, media, send });
  const pages = Math.max(1, Math.ceil(peers.length / PAGE));

  useEffect(() => {
    if (page >= pages) setPage(pages - 1);
  }, [page, pages]);

  useEffect(() => {
    let live: Media | null = null;
    let gone = false;
    startMedia().then((m) => {
      if (gone) return m.stop();
      live = m;
      setMedia(m);
    });
    return () => {
      gone = true;
      live?.stop();
    };
  }, []);

  // Cada welcome é uma conexão nova com a sala (inclusive depois de cair): o servidor só sabe das
  // faixas e do mic/câmera se a gente contar de novo. Sem isso, quem reconecta some pros outros.
  const joined = useRef(false);
  useEffect(() => {
    if (!view.self || !media) return;
    const s = media.get();
    send({ t: "join", mic: s.mic, cam: s.cam });
    if (s.sharing) send({ t: "state", sharing: true });
    media.onTracks((tracks) => send({ t: "tracks", tracks }));
    if (!joined.current) cue("join", 0.04);
    joined.current = true;
  }, [view.self, view.welcomed, media]);

  useEffect(() => {
    if (!local || !joined.current) return;
    send({ t: "state", mic: local.mic, cam: local.cam, sharing: local.sharing });
  }, [local?.mic, local?.cam, local?.sharing]);

  useEffect(() => {
    const failure = local?.micFailure;
    if (failure) notify(MIC_FAILURE[failure.reason], "warn", undefined, 9000);
  }, [local?.micFailure?.at]);

  useEffect(() => {
    markRead(!mini && sideOpen);
  }, [mini, sideOpen]);

  const autoRecorded = useRef(false);
  useEffect(() => {
    if (autoRecorded.current || !host || room?.kind !== "tersaas" || !view.self || !media || state?.recording) return;
    autoRecorded.current = true;
    rec.toggle();
  }, [host, room?.kind, view.self, media, state?.recording]);

  const nextUp = state?.lineup[0]?.user.id === me.id;
  const [tiles, setTiles] = useState<Box | null>(null);
  const onStage = state?.presentation?.presenter.id === me.id;
  const asking = handQueue(peers, state?.handOrder);
  const placeIn = (list: { user: { id: string } }[] = []) => list.findIndex((l) => l.user.id === me.id) + 1 || null;
  const places = { ask: placeIn(asking), present: placeIn(state?.lineup), onStage };
  useEffect(() => {
    if (!nextUp) return;
    cue("turn", 0.05);
    notify("Você é o próximo. Deixa a aba do projeto aberta.", "info", undefined, 6000);
  }, [nextUp]);
  useEffect(() => {
    if (!onStage) return;
    cue("turn", 0.06);
    notify("Sua vez! O palco é seu.", "ok", { label: "compartilhar tela", run: () => media?.toggleShare() }, 7000);
  }, [onStage]);

  const leave = useCallback(async () => {
    const recording = rec.recording ? await rec.stop() : rec.saved;
    if (mini) notify(`Você saiu de ${title}`, "info");
    leaveCall(mini ? null : { roomId, seconds: Math.floor((Date.now() - joinedAt.current) / 1000), recording });
  }, [rec, mini, title, roomId]);

  useEffect(() => {
    if (view.ended) leave();
  }, [view.ended]);

  // A sala saiu do ar e mandou todo mundo pra outra: troca de call direto, sem passar pela tela de saída.
  useEffect(() => {
    const to = view.movedTo;
    if (!to || to === roomId) return;
    notify("Essa sala saiu do ar. Te levamos pra call que está rolando agora.", "info", undefined, 6000);
    joinCall(to);
    if (!mini) navigate({ to: "/sala/$roomId", params: { roomId: to }, replace: true });
  }, [view.movedTo]);

  useEffect(() => {
    if (!view.kicked) return;
    notify(
      view.kicked === "ban" ? "Você foi banido das salas pela moderação." : "Você foi removido da sala pela moderação.",
      "warn",
      undefined,
      7000,
    );
    leave();
  }, [view.kicked]);

  // A moderação (pelo Call Manager) mandou este navegador gravar, pausar, retomar ou parar.
  useEffect(() => {
    const cmd = view.recordCmd;
    if (!cmd) return;
    if (cmd.action === "start") rec.start();
    else if (cmd.action === "stop") rec.stop();
    else rec.pause(cmd.action === "pause");
  }, [view.recordCmd?.at]);

  useEffect(() => {
    if (view.notice) notify(`📣 ${view.notice.text}`, "info", undefined, 8000);
  }, [view.notice?.at]);

  // Mute forçado pela moderação: desliga o mic local e avisa.
  const mutedSeen = useRef(0);
  useEffect(() => {
    if (view.muted === mutedSeen.current) return;
    mutedSeen.current = view.muted;
    if (local?.mic) media?.toggleMic();
    notify("A moderação silenciou seu microfone.", "info", undefined, 5000);
  }, [view.muted]);

  const expand = () => navigate({ to: "/sala/$roomId", params: { roomId } });
  const shrink = () => {
    // A página inicial já é a call, então quem minimiza vai pras gravações.
    queryClient.invalidateQueries({ queryKey: keys.rooms });
    navigate({ to: "/gravacoes" });
  };

  if (mini)
    return (
      <>
        <Speakers peers={peers} self={view.self} media={media} onSpeak={markSpoke} />
        <Mini title={title} peers={peers} self={view.self} state={state} media={media} local={local} onExpand={expand} onLeave={leave} />
      </>
    );

  const copyLink = () => {
    navigator.clipboard?.writeText(location.href);
    notify("Link copiado. Manda pra galera.", "ok");
  };

  const recFor = state?.recording ? Math.floor((now - state.recording.since) / 1000) : 0;
  const status = desk ? (
    <FocusIsland focus={state?.focus ?? null} now={now} />
  ) : (
    <span className="flex h-9 items-center gap-2 px-4 text-[12.5px] font-medium whitespace-nowrap">
      <span className="flex items-center gap-1.5 font-bold tracking-wide text-signal-stop uppercase">
        <i className="live-dot size-2 bg-signal-stop" /> ao vivo
      </span>
      <span className="text-chrome-mute tabular">
        · {!state?.recording ? `${peers.length} na sala` : state.recording.paused ? "gravação pausada" : `gravando ${clockTime(recFor)}`}
      </span>
    </span>
  );

  // Quem "puxa" a sala no cartão de baixo: host presente, senão quem chegou primeiro.
  const lead = peers.find((p) => state && hosts(p.user, state)) ?? peers[0] ?? null;
  const chatPanel = (
    <LiveChat
      chat={view.chat}
      state={state}
      peers={peers}
      watching={view.watching}
      live={view.status === "open"}
      me={user}
      onSay={(text, replyTo) => {
        send({ t: "chat", text, replyTo });
        cue("send", 0.03);
      }}
      onReact={(id, emoji) => send({ t: "chat:react", id, emoji })}
      onGate={() => {}}
      draft={draft}
      onCollapse={() => setSideOpen(false)}
      onPix={() => setDonating(true)}
      inCall
      className={`rounded-[22px] ring-[1.5px] ring-line-strong ${wide ? "h-full" : "h-[min(460px,62svh)]"}`}
      panels={[
        {
          id: "pessoas",
          label: "Pessoas",
          badge: 0,
          node: <People peers={peers} self={view.self} />,
        },
        {
          id: "filas",
          label: "Filas",
          badge: asking.length + (state?.lineup.length ?? 0),
          node: state && <StagePanel state={state} peers={peers} host={host} send={send} />,
        },
      ]}
    />
  );

  return (
    <div className="fixed inset-0 z-[70] flex flex-col overflow-hidden bg-chrome text-chrome-text">
      <Speakers peers={peers} self={view.self} media={media} onSpeak={markSpoke} />
      <AudioBlocked />
      <PersonCardHost />
      <DonateSheet roomId={roomId} open={donating} onClose={() => setDonating(false)} />
      <SponsorSheet roomId={roomId} sponsor={state?.sponsor ?? null} open={sponsoring} onClose={() => setSponsoring(false)} />
      <TopBar
        center={
          <div ref={island}>
            <Island notch idle={status} onSize={fit} />
          </div>
        }
        railed={railed}
        expanded={navExpanded}
        onToggle={() => setPrefs({ navExpanded: !navExpanded })}
        onOpen={setModal}
      />
      <div className="flex min-h-0 flex-1">
        {railed && (
          <div className="h-full shrink-0" style={{ width: navExpanded ? 232 : 76 }}>
            <Rail onOpen={setModal} expanded={navExpanded} />
          </div>
        )}
        <div className="relative grid min-h-0 min-w-0 flex-1 grid-rows-[auto_minmax(0,1fr)] md:pr-2 md:pb-2">
          <div className="h-3.5" aria-hidden="true" />
          <Dome ref={dome} notch={notch} corner={wide ? 28 : 24} className={wide ? "" : "mx-1.5"}>
            <div className="flex h-full min-h-0">
              <main className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-canvas text-text">
                {/* O vídeo fica sempre no escuro, como em qualquer player; o resto segue o tema. */}
                <section ref={stage} data-theme="dark" className="@container relative shrink-0 bg-[#0d0c0b] text-text">
                  <div
                    className={`relative mx-auto w-full ${full.on ? "h-svh" : "aspect-video max-h-[calc(100svh-160px)] min-h-[320px] max-sm:min-h-[460px]"}`}
                  >
                    <div
                      className={`absolute inset-x-2 top-12 bottom-[84px] sm:inset-x-4 ${full.on && floatChat ? "sm:right-[min(364px,calc(40vw+24px))]" : ""}`}
                    >
                      {state?.board?.open ? (
                        <div className="grid h-full min-h-0 grid-rows-[100px_minmax(0,1fr)] gap-3.5">
                          <Stage
                            peers={peers}
                            self={view.self}
                            state={state}
                            media={media}
                            local={local}
                            host={host}
                            onPin={(peerId) => send({ t: "spotlight", peerId })}
                            compact
                          />
                          <Board board={state.board} meId={me.id} host={host} send={send} />
                        </div>
                      ) : view.status === "connecting" && !peers.length ? (
                        <Arriving />
                      ) : (
                        <Stage
                          peers={peers}
                          self={view.self}
                          state={state}
                          media={media}
                          local={local}
                          host={host}
                          page={page}
                          onFit={setTiles}
                          onPin={(peerId) => send({ t: "spotlight", peerId })}
                        />
                      )}
                      <IslandPix alert={state?.alert ?? null} onClear={host ? () => send({ t: "alert:clear" }) : undefined} />
                      <AnimatePresence>
                        {state?.featured && (
                          <Featured
                            key={state.featured.id}
                            message={state.featured}
                            canClear={host}
                            onClear={() => send({ t: "feature", id: null })}
                          />
                        )}
                      </AnimatePresence>
                      <DeckOverlay state={state} box={tiles} />
                      <AnimatePresence>
                        {state?.poll && (
                          <div className="absolute top-3 right-3 z-10">
                            <PollCard poll={state.poll} meId={me.id} host={host} send={send} />
                          </div>
                        )}
                      </AnimatePresence>
                      <Reactions bursts={view.bursts} />
                    </div>

                    {full.supported && (
                      <div className="absolute top-2.5 right-3 z-30 flex items-center gap-2 sm:right-4">
                        {full.on && (
                          <button
                            onClick={() => setFloatChat((v) => !v)}
                            aria-pressed={floatChat}
                            className={`flex h-9 press items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold backdrop-blur-sm ${floatChat ? "bg-white/90 text-black" : "bg-black/55 text-white hover:bg-black/70"}`}
                          >
                            <ChatCircle weight="fill" className="size-4" /> chat
                          </button>
                        )}
                        <button
                          onClick={full.toggle}
                          aria-label={full.on ? "sair da tela cheia" : "tela cheia"}
                          title={full.on ? "Sair da tela cheia (Esc)" : "Tela cheia"}
                          className="grid size-9 press place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm hover:bg-black/70"
                        >
                          {full.on ? (
                            <CornersIn weight="bold" className="size-[18px]" />
                          ) : (
                            <CornersOut weight="bold" className="size-[18px]" />
                          )}
                        </button>
                      </div>
                    )}
                    <AnimatePresence>
                      {full.on && floatChat && (
                        <FloatingChat
                          chat={view.chat}
                          onSay={(text) => {
                            send({ t: "chat", text });
                            cue("send", 0.03);
                          }}
                        />
                      )}
                    </AnimatePresence>

                    <div className="absolute top-3 left-3 flex items-center gap-2 sm:left-4">
                      <AnimatePresence>
                        {state?.pix && <PixChip roomId={roomId} onOpen={() => setDonating(true)} className="@min-[1000px]:hidden" />}
                      </AnimatePresence>
                      {full.on && state?.recording && (
                        <span className="flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[12px] font-semibold text-white tabular">
                          <i className={`size-2 rounded-full ${state.recording.paused ? "bg-signal" : "animate-pulse bg-signal-stop"}`} />
                          {state.recording.paused ? "gravação pausada" : `gravando ${clockTime(recFor)}`}
                        </span>
                      )}
                      {view.status === "lost" && (
                        <span className="flex items-center gap-1.5 rounded-full bg-signal-stop/20 px-2.5 py-1 text-[12px] text-signal-stop">
                          <WifiSlash className="size-3.5" /> reconectando
                        </span>
                      )}
                      <AnimatePresence>
                        {rec.saving && (
                          <motion.span
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="text-[12px] text-white/70"
                          >
                            salvando gravação…
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>

                    {pages > 1 && (
                      <div className="absolute right-4 bottom-[96px] flex items-center gap-2">
                        {Array.from({ length: pages }, (_, i) => (
                          <button
                            key={i}
                            onClick={() => setPage(i)}
                            aria-label={`página ${i + 1}`}
                            aria-current={i === page}
                            className="grid h-4 place-items-center"
                          >
                            <motion.i
                              animate={{ width: i === page ? 28 : 8 }}
                              transition={{ type: "spring", stiffness: 420, damping: 32 }}
                              className={`block h-2 rounded-full ${i === page ? "bg-white" : "bg-white/30"}`}
                            />
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Acima do slide do deck (z-25): os menus dos controles abrem por cima dele. */}
                    <div className="absolute inset-x-3 bottom-3 z-30 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-3 sm:inset-x-4">
                      <div className="hidden justify-self-start @min-[1000px]:block">
                        <AnimatePresence>{state?.pix && <PixTicket roomId={roomId} onOpen={() => setDonating(true)} />}</AnimatePresence>
                      </div>
                      <div className="col-start-2">
                        <Controls
                          local={local}
                          places={places}
                          onMic={() => media?.toggleMic()}
                          onCam={() => media?.toggleCam()}
                          onShare={() => media?.toggleShare()}
                          onLeave={leave}
                          onDevice={(kind, id) => media?.switchDevice(kind, id)}
                          send={send}
                        />
                      </div>
                      {(state?.sponsor || state?.pix) && (
                        <div className="flex min-w-0 justify-end @max-[959px]:absolute @max-[959px]:right-1 @max-[959px]:bottom-[calc(100%+22px)]">
                          <SponsorSlot sponsor={state.sponsor} onOpen={() => setSponsoring(true)} />
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                {!wide && sideOpen && <div className="px-3 pt-3 sm:px-8">{chatPanel}</div>}

                <div className="grid gap-6 px-4 py-5 sm:px-8">
                  <div className="flex flex-wrap items-start gap-4">
                    <span className="relative shrink-0">
                      {lead ? (
                        <button
                          onClick={(e) => showPerson(lead.user, e.currentTarget, lead.badges ?? [])}
                          aria-label={`perfil de ${lead.user.name}`}
                          className="block rounded-full p-[3px] ring-[3px] ring-signal"
                        >
                          <Avatar user={lead.user} size="lg" />
                        </button>
                      ) : (
                        <img src="/biipo/logo-180.png" alt="" className="size-[58px] rounded-full bg-fill p-2 ring-[3px] ring-signal" />
                      )}
                      <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-[5px] bg-signal px-1.5 py-px text-[10px] font-bold whitespace-nowrap text-signal-ink uppercase">
                        ao vivo
                      </span>
                    </span>
                    <div className="grid min-w-0 flex-1 gap-1">
                      <h1 className="truncate text-[22px] leading-tight font-bold">{title}</h1>
                      <p className="truncate text-[14.5px] text-text">
                        {state?.presentation
                          ? `${state.presentation.presenter.name} está apresentando${state.presentation.project ? ` o ${state.presentation.project.name}` : ""}`
                          : lead
                            ? `com ${lead.user.name}${peers.length > 1 ? ` e mais ${peers.length - 1}` : ""}`
                            : "a sala está aberta"}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[13px]">
                        {room && KIND[room.kind] !== title && <span className="font-semibold text-accent-ink">{KIND[room.kind]}</span>}
                        <span className="rounded-full bg-fill px-2.5 py-0.5 font-medium text-mute">Português</span>
                        <span className="rounded-full bg-fill px-2.5 py-0.5 font-medium text-mute tabular">{hm(now)}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {me.role === "admin" && (
                        <Button
                          icon={ShieldStar}
                          onClick={() => window.open("/admin", "admin")}
                          title="Gerenciar sala (abre a administração em outra aba)"
                        >
                          Gerenciar sala
                        </Button>
                      )}
                      <span
                        className="flex items-center gap-1.5 px-2 text-[14px] font-semibold text-live tabular"
                        title="na call + assistindo"
                      >
                        <Users weight="fill" className="size-4" /> {Math.max(view.watching, peers.length)} assistindo
                      </span>
                      <RoundButton icon={ShareNetwork} label="compartilhar link" tone="plain" onClick={copyLink} />
                      <RoundButton icon={PictureInPicture} label="minimizar e usar o app" tone="plain" onClick={shrink} />
                      {!sideOpen && (
                        <span className="relative">
                          <RoundButton icon={ChatCircle} label="abrir chat" tone="secondary" onClick={() => setSideOpen(true)} />
                          {view.unread > 0 && <i className="absolute top-1 right-1 size-2.5 rounded-full bg-accent ring-2 ring-canvas" />}
                        </span>
                      )}
                    </div>
                  </div>

                  {desk && <FocusBar focus={state?.focus ?? null} self={self} now={now} send={send} />}
                  <AnimatePresence>
                    {state?.presentation && (
                      <Pitch key={state.presentation.startedAt} p={state.presentation} meId={me.id} host={host} send={send} />
                    )}
                  </AnimatePresence>

                  <section className="grid gap-4 rounded-[18px] bg-card p-5 shadow-card sm:p-6">
                    <h2 className="text-[17px] font-bold">Sobre a sala</h2>
                    <p className="max-w-[70ch] text-[14px] leading-relaxed text-mute">{room ? ABOUT[room.kind] : ABOUT.livre}</p>
                    {peers.length > 0 && (
                      <ul className="flex flex-wrap gap-2">
                        {peers.map((p) => (
                          <li key={p.id}>
                            <button
                              onClick={(e) => showPerson(p.user, e.currentTarget, p.badges ?? [])}
                              className="flex items-center gap-2 rounded-full bg-fill py-1 pr-3 pl-1 text-[13px] font-medium hover:bg-fill-hover"
                            >
                              <Avatar user={p.user} size="xs" />
                              {p.id === view.self ? "Você" : p.user.name.split(" ")[0]}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              </main>

              {wide && sideOpen && <div className="h-full w-[348px] shrink-0 bg-canvas p-2 pl-0">{chatPanel}</div>}
            </div>
          </Dome>
        </div>
      </div>
      {modal === "group" && <WhatsApp onClose={() => setModal(null)} />}
      {modal === "profile" && <Profile me={me} onClose={() => setModal(null)} />}
      <Notes />
    </div>
  );
}

const ABOUT: Record<string, string> = {
  principal: "A sala que fica aberta o dia todo: chega, trabalha junto, puxa assunto e pede ajuda pra galera do club.",
  tersaas: "Terça de SaaS: toda terça às 19h quem quiser apresenta o projeto, todo mundo vota e dá feedback.",
  pitch: "Noite de apresentações: founders mostram o que estão construindo em poucos minutos.",
  board: "Quadro de ideias: todo mundo cola notas, vota e decide junto.",
  convidado: "Conversa com convidado: alguém de fora conta o que aprendeu e responde a galera.",
  livre: "Sala aberta por alguém do club. Entra, se apresenta e chega junto na conversa.",
  cowork: "Mesa de cowork: cada um no seu, com foco e pausa juntos.",
};

interface MiniProps {
  title: string;
  peers: Peer[];
  self: string | null;
  state: RoomState | null;
  media: Media | null;
  local: MediaState | null;
  onExpand: () => void;
  onLeave: () => void;
}

function Mini({ title, peers, self, state, media, local, onExpand, onLeave }: MiniProps) {
  const lead =
    peers.find((p) => p.sharing) ??
    peers.find((p) => p.id === state?.spotlight) ??
    peers.find((p) => p.user.id === state?.presentation?.presenter.id) ??
    peers.find((p) => p.id !== self) ??
    peers.find((p) => p.id === self);
  return (
    <motion.div
      drag
      dragMomentum={false}
      initial={{ opacity: 0, scale: 0.9, y: 24 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 360, damping: 30 }}
      data-theme="dark"
      className="fixed right-3 bottom-[calc(88px+env(safe-area-inset-bottom))] z-[70] w-[200px] cursor-grab touch-none rounded-[26px] bg-chrome p-1.5 text-text shadow-[0_24px_60px_-20px_rgb(0_0_0/0.7),0_0_0_1px_rgb(255_255_255/0.08)] active:cursor-grabbing md:right-5 md:bottom-5 md:w-[300px]"
    >
      <div className="relative aspect-video overflow-hidden rounded-[20px] bg-chrome-fill" onDoubleClick={onExpand}>
        <LayoutGroup id="mini">
          {lead ? (
            lead.sharing ? (
              <ScreenTile peer={lead} media={media} local={local} isSelf={lead.id === self} />
            ) : (
              <Tile peer={lead} media={media} local={local} isSelf={lead.id === self} quality="low" className="h-full w-full" />
            )
          ) : (
            <Arriving />
          )}
        </LayoutGroup>
      </div>
      <div className="flex items-center gap-1 pt-1.5 pl-2">
        <span className="grid min-w-0 flex-1 leading-tight">
          <b className="truncate text-[12.5px] font-semibold">{title}</b>
          <span className="flex items-center gap-1.5 text-[11px] text-chrome-mute tabular">
            <i className="live-dot size-1.5" /> {peers.length} na sala
          </span>
        </span>
        <RoundButton
          size="sm"
          tone={local?.mic ? "chrome" : "danger"}
          icon={local?.mic ? Microphone : MicrophoneSlash}
          label={local?.mic ? "mutar" : "falar"}
          onClick={() => media?.toggleMic()}
        />
        <RoundButton
          size="sm"
          tone={local?.cam ? "chrome" : "danger"}
          icon={local?.cam ? VideoCamera : VideoCameraSlash}
          label={local?.cam ? "desligar câmera" : "ligar câmera"}
          onClick={() => media?.toggleCam()}
          className="max-md:hidden"
        />
        <RoundButton size="sm" tone="chrome" icon={ArrowsOutSimple} label="voltar pra sala" onClick={onExpand} />
        <RoundButton size="sm" tone="danger" icon={PhoneX} label="sair da sala" onClick={onLeave} />
      </div>
    </motion.div>
  );
}

/** Mensagem do chat colocada em evidência pela moderação — aparece sobre o grid pra todo mundo. */
function Featured({ message, canClear, onClear }: { message: ChatMessage; canClear: boolean; onClear: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -16, x: "-50%", scale: 0.96 }}
      animate={{ opacity: 1, y: 0, x: "-50%", scale: 1 }}
      exit={{ opacity: 0, y: -10, x: "-50%", scale: 0.97 }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
      className="absolute top-3 left-1/2 z-20 w-[min(560px,calc(100%-24px))]"
    >
      <div className="flex items-start gap-3 rounded-[20px] bg-chrome/95 p-3.5 pl-4 shadow-[0_18px_50px_-18px_rgb(0_0_0/0.7),inset_0_0_0_1px_rgb(240_195_90/0.65)]">
        <Avatar user={message.from} size="sm" />
        <div className="grid min-w-0 flex-1 gap-0.5">
          <b className="text-[12px] font-semibold text-[#f0c35a]">{message.from.name}</b>
          <p className="text-[14px] leading-snug break-words text-chrome-text">{message.text}</p>
        </div>
        {canClear && (
          <button
            onClick={onClear}
            aria-label="tirar de evidência"
            className="grid size-7 shrink-0 press place-items-center rounded-full bg-chrome-fill text-chrome-text"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    </motion.div>
  );
}

function Arriving() {
  return (
    <div className="grid h-full place-items-center">
      <div className="grid justify-items-center gap-3">
        <span className="loading loading-md loading-dots text-accent-ink" />
        <span className="text-[13px] text-mute">abrindo a porta…</span>
      </div>
    </div>
  );
}

// Safari/iOS/Firefox seguraram o áudio da sala: um toque em qualquer lugar destrava, este botão deixa isso óbvio.
function AudioBlocked() {
  const blocked = useAudioBlocked();
  return (
    <AnimatePresence>
      {blocked && (
        <motion.button
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          onClick={unlockAudio}
          className="fixed top-16 left-1/2 z-50 flex h-11 -translate-x-1/2 press items-center gap-2 rounded-full bg-accent px-5 text-[14px] font-semibold text-on-accent shadow-lg"
        >
          <SpeakerSlash weight="bold" className="size-[18px]" /> Toca aqui pra ativar o som
        </motion.button>
      )}
    </AnimatePresence>
  );
}
