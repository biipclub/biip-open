import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { renderSVG } from "uqr";
import { PixelButton } from "../../components/PixelButton";
import { PixelDialog } from "../../components/PixelDialog";
import { sessionQuery } from "../../lib/queries";

const STEPS = [
  "Toca em “Abrir no WhatsApp”. No computador, também dá pra apontar a câmera do celular pro código.",
  "O WhatsApp mostra o convite do grupo. Confirma que quer entrar.",
  "Chegou? Conta quem você é e o que você vende.",
];

/** Sem convite o QR Code borrado é só enfeite: não leva pro grupo. */
const DECOY = "https://biip.club";

/** Como entrar no grupo do WhatsApp. Sem o convite no servidor, as vagas estão fechadas. */
export function WhatsApp({ onClose }: { onClose: () => void }) {
  const link = useQuery(sessionQuery).data?.whatsapp;
  const code = useMemo(() => `data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(link ?? DECOY, { border: 2, ecc: "M" }))}`, [link]);
  return (
    <PixelDialog title="Grupo do WhatsApp" width={560} onClose={onClose}>
      <div className="grid gap-4 overflow-y-auto px-4 pb-5 text-[13px] leading-normal">
        <p>É onde a galera conversa entre um evento e outro.</p>
        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_168px]">
          {link ? (
            <ol className="grid list-decimal content-start gap-2 pl-5">
              {STEPS.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          ) : (
            <div className="grid content-start gap-2">
              <p className="font-bold">Em breve vamos abrir mais vagas</p>
              <p>O grupo está fechado por enquanto. Quando abrir, o convite aparece aqui.</p>
            </div>
          )}
          <div className="size-[168px] overflow-hidden border border-line-strong bg-white max-sm:hidden">
            <img
              src={code}
              alt={link ? "QR Code do grupo" : ""}
              draggable={false}
              className={`size-full ${link ? "" : "blur-[7px] select-none"}`}
            />
          </div>
        </div>
        {link ? (
          <PixelButton tone="wine" href={link} className="justify-self-start">
            Abrir no WhatsApp
          </PixelButton>
        ) : (
          <PixelButton tone="wine" disabled className="justify-self-start">
            Abrir no WhatsApp
          </PixelButton>
        )}
      </div>
    </PixelDialog>
  );
}
