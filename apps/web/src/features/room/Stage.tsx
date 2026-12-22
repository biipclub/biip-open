import { LayoutGroup } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Peer, RoomState } from "@connect/shared";
import { ProjectShot } from "../../components/ProjectShot";
import type { Box } from "./DeckOverlay";
import type { MediaState, Puller } from "./media";
import { ScreenTile, Tile } from "./Tile";

interface Props {
  peers: Peer[];
  self: string | null;
  state: RoomState | null;
  media: Puller | null;
  local: MediaState | null;
  host: boolean;
  onPin: (peerId: string | null) => void;
  compact?: boolean;
  page?: number;
  /** Tamanho do bloco de quadros na grade; `null` quando o palco ocupa tudo. */
  onFit?: (box: Box | null) => void;
}

export const PAGE = 12;
const GAP = 14;
const RATIO = 1.3;

function fit(n: number, w: number, h: number) {
  let best = { cols: 1, width: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const width = Math.min((w - GAP * (cols - 1)) / cols, ((h - GAP * (rows - 1)) / rows) * RATIO);
    if (width > best.width) best = { cols, width };
  }
  return best;
}

function useBox() {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, box] as const;
}

export function Stage({ peers, self, state, media, local, host, onPin, compact = false, page = 0, onFit }: Props) {
  const sharer = peers.find((p) => p.sharing);
  const lead =
    (state?.spotlight && peers.find((p) => p.id === state.spotlight)) ||
    peers.find((p) => p.user.id === state?.presentation?.presenter.id) ||
    null;
  const focus = sharer ?? lead;
  const pitched = lead && lead.user.id === state?.presentation?.presenter.id ? state.presentation.project : null;
  const pin = (p: Peer) => (host ? () => onPin(state?.spotlight === p.id ? null : p.id) : undefined);
  const fixed = new Set(state?.pinned ?? []);

  if (compact) {
    return (
      <div className="flex h-full gap-2.5 overflow-x-auto">
        {peers.slice(0, 10).map((p) => (
          <Tile
            key={p.id}
            peer={p}
            media={media}
            local={local}
            isSelf={p.id === self}
            quality="low"
            className="aspect-video h-full shrink-0"
          />
        ))}
      </div>
    );
  }

  if (focus) {
    const rest = peers.filter((p) => p.id !== focus.id || !!sharer);
    return (
      <LayoutGroup>
        <div className="grid h-full min-h-0 gap-3.5 max-lg:grid-rows-[minmax(0,1fr)_110px] lg:grid-cols-[minmax(0,1fr)_200px]">
          <div className="min-h-0">
            {sharer ? (
              <ScreenTile peer={sharer} media={media} local={local} isSelf={sharer.id === self} />
            ) : pitched ? (
              <div className="relative h-full overflow-hidden rounded-[22px] bg-chrome-fill">
                <div className="absolute inset-[5%] grid place-items-center" style={{ containerType: "size" }}>
                  <ProjectShot project={pitched} className="w-[min(100cqw,160cqh)] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]" />
                </div>
                <div className="absolute right-3 bottom-3 aspect-video w-[22%] min-w-[150px]">
                  <Tile peer={focus} media={media} local={local} isSelf={focus.id === self} quality="low" className="h-full w-full" />
                </div>
              </div>
            ) : (
              <Tile
                peer={focus}
                media={media}
                local={local}
                isSelf={focus.id === self}
                quality="high"
                spotlit
                pinned={fixed.has(focus.id)}
                onPin={pin(focus)}
                className="h-full"
              />
            )}
          </div>
          <div className="flex min-h-0 gap-2.5 overflow-auto lg:flex-col">
            {rest.slice(0, 12).map((p) => (
              <Tile
                key={p.id}
                peer={p}
                media={media}
                local={local}
                isSelf={p.id === self}
                quality="low"
                pinned={fixed.has(p.id)}
                onPin={pin(p)}
                className="aspect-video shrink-0 max-lg:h-full lg:w-full"
              />
            ))}
            {rest.length > 12 && (
              <div className="grid aspect-video shrink-0 place-items-center rounded-[22px] bg-chrome-fill text-[13px] text-mute">
                +{rest.length - 12}
              </div>
            )}
          </div>
        </div>
      </LayoutGroup>
    );
  }

  return <Grid peers={peers} self={self} media={media} local={local} pin={pin} page={page} fixed={fixed} onFit={onFit} />;
}

function Grid({
  peers,
  self,
  media,
  local,
  pin,
  page,
  fixed,
  onFit,
}: Pick<Props, "peers" | "self" | "media" | "local" | "onFit"> & {
  pin: (p: Peer) => (() => void) | undefined;
  page: number;
  fixed: Set<string>;
}) {
  const [ref, box] = useBox();
  const shown = peers.slice(page * PAGE, page * PAGE + PAGE);
  const best = fit(shown.length, box.w, box.h);
  const { cols } = best;
  const width = Math.floor(best.width);
  const rows = Math.ceil(shown.length / cols);
  const w = cols * width + GAP * (cols - 1);
  const h = (rows * width) / RATIO + GAP * (rows - 1);
  useEffect(() => {
    if (!width) return;
    onFit?.({ w, h });
    return () => onFit?.(null);
  }, [onFit, width, w, h]);
  return (
    <LayoutGroup>
      <div ref={ref} className="relative h-full min-h-0">
        <div className="absolute inset-0 mx-auto flex flex-wrap content-center justify-center" style={{ gap: GAP, width: w }}>
          {box.w > 0 &&
            shown.map((p) => (
              <Tile
                key={p.id}
                peer={p}
                media={media}
                local={local}
                isSelf={p.id === self}
                quality={width > 420 ? "high" : "low"}
                pinned={fixed.has(p.id)}
                onPin={pin(p)}
                className="shrink-0"
                style={{ width, aspectRatio: RATIO }}
              />
            ))}
        </div>
      </div>
    </LayoutGroup>
  );
}
