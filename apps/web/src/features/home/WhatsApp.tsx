import { useQuery } from "@tanstack/react-query";
import { WhatsappLogo } from "@phosphor-icons/react";
import { useMemo } from "react";
import { renderSVG } from "uqr";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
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
    <Modal title="Grupo do WhatsApp" width={560} onClose={onClose}>
      <div className="grid gap-4 overflow-y-auto px-6 pb-6 text-[14px] leading-relaxed">
        <p className="text-mute">É onde a galera conversa entre um evento e outro.</p>
        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_168px]">
          {link ? (
            <ol className="grid list-decimal content-start gap-2 pl-5">
              {STEPS.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          ) : (
            <div className="grid content-start gap-2">
              <p className="text-[16px] font-semibold">Em breve vamos abrir mais vagas</p>
              <p className="text-mute">O grupo está fechado por enquanto. Quando abrir, o convite aparece aqui.</p>
            </div>
          )}
          <div className="size-[168px] overflow-hidden rounded-[20px] bg-white shadow-lift max-sm:hidden">
            <img
              src={code}
              alt={link ? "QR Code do grupo" : ""}
              draggable={false}
              className={`size-full ${link ? "" : "blur-[7px] select-none"}`}
            />
          </div>
        </div>
        {link ? (
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            className="flex h-12 press items-center justify-center gap-2 rounded-full bg-accent text-[15px] font-medium text-on-accent hover:bg-accent-hover"
          >
            <WhatsappLogo weight="fill" className="size-5" /> Abrir no WhatsApp
          </a>
        ) : (
          <Button tone="primary" size="lg" wide disabled icon={WhatsappLogo}>
            Abrir no WhatsApp
          </Button>
        )}
      </div>
    </Modal>
  );
}
