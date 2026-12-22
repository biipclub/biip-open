import { PencilSimple } from "@phosphor-icons/react";
import { useState } from "react";
import { cutAtWord, type ConnectEvent } from "@connect/shared";
import { PixelButton } from "../../components/PixelButton";
import { useMe } from "../../lib/queries";
import { Banner } from "../start/Banner";
import { Curved } from "../start/Curved";
import { CREAM, INK, PIXEL_FONT } from "../start/pixel";
import { NewEvent } from "./NewEvent";
import { whenOf } from "./when";

const SHADOW = { textShadow: `0 2px 0 ${INK}` };

/** O que cabe em duas ou três linhas do pano. */
const NOTE = 110;

/** Nome curto grita, nome comprido cabe. */
const sizeFor = (title: string) =>
  title.length <= 16
    ? "text-[min(44px,11vw)] sm:text-[80px]"
    : title.length <= 34
      ? "text-[32px] sm:text-[52px]"
      : "text-[24px] sm:text-[36px]";

/** O pano do meio da arena. */
export function Sign({ above, title, below, note }: { above?: string; title: string; below?: string; note?: string }) {
  return (
    <Banner>
      {above && (
        <p className="text-[14px] leading-snug font-semibold sm:text-[19px]" style={SHADOW}>
          <Curved text={above} tilt />
        </p>
      )}
      <h1
        className={`max-w-[min(680px,68vw)] leading-none font-bold text-balance ${sizeFor(title)}`}
        style={{ fontFamily: PIXEL_FONT, textShadow: `0 5px 0 ${INK}` }}
      >
        <Curved text={title} />
      </h1>
      {below && (
        <p
          className="text-[24px] leading-none font-bold text-[#ffd98a] tabular sm:text-[34px]"
          style={{ ...SHADOW, fontFamily: PIXEL_FONT }}
        >
          <Curved text={below} />
        </p>
      )}
      {note && (
        <p className="max-w-[min(480px,60vw)] pt-1 text-[14px] leading-snug font-medium text-balance sm:text-[16px]" style={SHADOW}>
          <Curved text={note} tilt />
        </p>
      )}
    </Banner>
  );
}

/** O próximo evento, no centro da arena. Quanto falta fica na porta, embaixo. */
export function NextEvent({ event }: { event: ConnectEvent }) {
  const me = useMe();
  const [editing, setEditing] = useState(false);
  // O admin cuida dos eventos na tela dele; aqui é só pra quem marcou.
  const owns = me?.id === event.host.id && me.role !== "admin";
  return (
    <section aria-label="Próximo evento" className="grid justify-items-center gap-6 text-center" style={{ color: CREAM }}>
      <Sign
        above={whenOf(event)}
        title={event.title}
        note={event.description.length > NOTE ? `${cutAtWord(event.description, NOTE)}...` : event.description}
      />
      {owns && (
        <PixelButton size="sm" icon={PencilSimple} onClick={() => setEditing(true)}>
          Editar
        </PixelButton>
      )}
      {owns && <NewEvent open={editing} onClose={() => setEditing(false)} event={event} />}
    </section>
  );
}
