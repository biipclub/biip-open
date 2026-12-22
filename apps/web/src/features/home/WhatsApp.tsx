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

/** Como entrar no grupo do WhatsApp. */
export function WhatsApp({ onClose }: { onClose: () => void }) {
  const link = useQuery(sessionQuery).data?.whatsapp;
  const code = useMemo(() => link && `data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(link, { border: 2, ecc: "M" }))}`, [link]);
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
          {code && (
            <img src={code} alt="QR Code do grupo" className="size-[168px] bg-white max-sm:hidden" style={{ boxShadow: pixelEdge() }} />
          )}
        </div>
        {link ? (
          <PixelButton tone="wine" icon={WhatsappLogo} href={link} className="mb-1 sm:justify-self-start">
            Abrir no WhatsApp
          </PixelButton>
        ) : (
          <p className="text-[15px] font-semibold">O convite não está disponível agora. Tenta de novo mais tarde.</p>
        )}
      </div>
    </PixelDialog>
  );
}
