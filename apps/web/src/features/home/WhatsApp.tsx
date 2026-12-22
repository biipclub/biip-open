import { WhatsappLogo } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { renderSVG } from "uqr";
import { PixelButton } from "../../components/PixelButton";
import { PixelDialog } from "../../components/PixelDialog";
import { WhatsAppMark } from "../../components/WhatsAppMark";
import { sessionQuery } from "../../lib/queries";
import { PIXEL_FONT, pixelEdge } from "../start/pixel";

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
    <PixelDialog
      title="Grupo do WhatsApp"
      icon={<WhatsAppMark className="size-[52px] shrink-0 sm:size-[78px]" />}
      laurels
      width={620}
      onClose={onClose}
    >
      <div className="grid gap-6 overflow-y-auto px-5 pt-1 pb-7 sm:px-10">
        <p className="text-[16px] leading-snug font-medium">É onde a galera conversa entre um evento e outro.</p>
        <div className="grid gap-7 sm:grid-cols-[minmax(0,1fr)_168px]">
          {link ? (
            <ol className="grid content-start gap-4">
              {STEPS.map((step, i) => (
                <li key={step} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 text-[15px] leading-snug font-medium">
                  <b className="text-[26px] leading-none text-[#8e2436]" style={{ fontFamily: PIXEL_FONT }}>
                    {i + 1}
                  </b>
                  {step}
                </li>
              ))}
            </ol>
          ) : (
            <div className="grid content-center gap-3">
              <p className="text-[26px] leading-tight text-balance text-[#8e2436] sm:text-[30px]" style={{ fontFamily: PIXEL_FONT }}>
                Em breve vamos abrir mais vagas
              </p>
              <p className="text-[15px] leading-snug font-medium">
                O grupo está fechado por enquanto. Quando abrir, o convite aparece aqui.
              </p>
            </div>
          )}
          <div className="size-[168px] overflow-hidden bg-white max-sm:hidden" style={{ boxShadow: pixelEdge() }}>
            <img
              src={code}
              alt={link ? "QR Code do grupo" : ""}
              draggable={false}
              className={`size-full ${link ? "" : "blur-[7px] select-none"}`}
            />
          </div>
        </div>
        {link ? (
          <PixelButton tone="wine" icon={WhatsappLogo} href={link} className="mb-1 sm:justify-self-start">
            Abrir no WhatsApp
          </PixelButton>
        ) : (
          <PixelButton tone="wine" icon={WhatsappLogo} disabled className="mb-1 sm:justify-self-start">
            Abrir no WhatsApp
          </PixelButton>
        )}
      </div>
    </PixelDialog>
  );
}
