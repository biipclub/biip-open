import { Microphone, MicrophoneSlash, VideoCamera, VideoCameraSlash, type Icon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { User } from "@connect/shared";
import { Avatar } from "../../components/Avatar";
import { Select } from "../../components/Field";
import { Biipo, Says } from "../../components/Biipo";
import { LevelBars } from "../../components/LevelBars";
import { Button } from "../../components/Button";
import { deviceLabel, openMedia, stopStream, useDevices, type Permission } from "../../lib/devices";
import { useLevel } from "../../lib/level";
import { setPrefs, usePrefs } from "../../lib/prefs";

/** O navegador já deixou usar os dois? Quem não sabe responder (Firefox antigo) conta como não. */
async function alreadyAllowed() {
  try {
    const names = ["camera", "microphone"] as unknown as PermissionName[];
    const all = await Promise.all(names.map((name) => navigator.permissions.query({ name })));
    return all.every((p) => p.state === "granted");
  } catch {
    return false;
  }
}

/** Último passo antes da call: liberar câmera e microfone, conferir e entrar. */
export function DeviceStep({ me, onJoin }: { me: User; onJoin: () => void }) {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    let gone = false;
    void alreadyAllowed().then((yes) => !gone && setAllowed(yes));
    return () => {
      gone = true;
    };
  }, []);
  if (allowed === null) return null;
  return allowed ? <Check me={me} onJoin={onJoin} /> : <Ask onAllowed={() => setAllowed(true)} onJoin={onJoin} />;
}

function Ask({ onAllowed, onJoin }: { onAllowed: () => void; onJoin: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Permission | null>(null);

  const allow = async () => {
    setBusy(true);
    let got = await openMedia({});
    // Computador sem câmera: o microfone sozinho já serve.
    if (got.error === "missing") got = await openMedia({ cam: false });
    stopStream(got.stream);
    setBusy(false);
    if (got.error) return setError(got.error);
    // Acabou de liberar: a câmera já aparece, mesmo que da última vez tenha entrado sem.
    setPrefs({ camOnJoin: true });
    onAllowed();
  };

  const without = () => {
    setPrefs({ micOnJoin: false, camOnJoin: false });
    onJoin();
  };

  return (
    <div className="grid justify-items-center gap-4 text-center">
      <Biipo is="waving" className="h-24 w-auto" />
      <p className="max-w-[40ch] text-[15px] leading-relaxed text-mute">
        Libera a câmera e o microfone pra participar. O navegador vai pedir a permissão.
      </p>
      {error && (
        <p role="alert" className="rounded-[14px] bg-burn-soft px-4 py-3 text-[13px] text-burn">
          {error === "denied"
            ? "O navegador bloqueou. Libera no cadeado ao lado do endereço e tenta de novo."
            : "Não achamos câmera nem microfone neste aparelho."}
        </p>
      )}
      <div className="grid w-full gap-1 pt-1">
        <Button tone="primary" size="lg" wide onClick={allow} autoFocus disabled={busy}>
          {busy ? "Esperando você liberar..." : error ? "Tentar de novo" : "Liberar câmera e microfone"}
        </Button>
        <Button tone="plain" size="lg" wide type="button" onClick={without}>
          Entrar sem os dois
        </Button>
      </div>
    </div>
  );
}

function Toggle({ on, onClick, icon: On, off: Off, label }: { on: boolean; onClick: () => void; icon: Icon; off: Icon; label: string }) {
  const Glyph = on ? On : Off;
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.88 }}
      onClick={onClick}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={`grid size-12 place-items-center rounded-full transition-colors ${on ? "bg-black/45 text-white backdrop-blur-sm hover:bg-black/60" : "bg-signal-stop text-white"}`}
    >
      <Glyph className="size-5" />
    </motion.button>
  );
}

function Check({ me, onJoin }: { me: User; onJoin: () => void }) {
  const prefs = usePrefs();
  const devices = useDevices();
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<Permission | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const mic = stream?.getAudioTracks()[0] ?? null;
  const level = useLevel(prefs.micOnJoin ? mic : null);

  useEffect(() => {
    let live: MediaStream | null = null;
    let cancelled = false;
    if (!prefs.micOnJoin && !prefs.camOnJoin) {
      setStream(null);
      setError(null);
      return;
    }
    openMedia({ mic: prefs.micOnJoin ? prefs.mic : false, cam: prefs.camOnJoin ? prefs.cam : false }).then(({ stream, error }) => {
      if (cancelled) return stopStream(stream);
      live = stream;
      setStream(stream);
      setError(error);
    });
    return () => {
      cancelled = true;
      stopStream(live);
    };
  }, [prefs.mic, prefs.cam, prefs.micOnJoin, prefs.camOnJoin]);

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);

  const camOn = prefs.camOnJoin && !!stream?.getVideoTracks()[0];

  return (
    <div className="grid gap-4">
      <div className="rounded-[28px] p-1.5 shadow-[inset_0_0_0_1px_var(--line-strong)]">
        <div className="relative aspect-video overflow-hidden rounded-[22px] bg-chrome text-chrome-text">
          {camOn ? (
            <video ref={video} autoPlay playsInline muted className="absolute inset-0 size-full -scale-x-100 object-cover" />
          ) : (
            <div className="grid h-full content-center justify-items-center gap-3 px-6 pb-14 text-center">
              <Avatar user={me} size="xl" />
              <p className="max-w-[34ch] text-[13px] text-chrome-mute">
                {error === "denied"
                  ? "O navegador bloqueou a câmera. Libera no cadeado ao lado do endereço."
                  : "Câmera desligada. Você entra com o seu biipo."}
              </p>
            </div>
          )}
          {prefs.micOnJoin && level > 0.3 && <Says className="absolute top-3 left-3">tô te ouvindo</Says>}
          <div className="absolute inset-x-3 bottom-3 flex items-center gap-2">
            <Toggle
              on={prefs.micOnJoin}
              icon={Microphone}
              off={MicrophoneSlash}
              label={prefs.micOnJoin ? "entrar com o microfone desligado" : "entrar com o microfone ligado"}
              onClick={() => setPrefs({ micOnJoin: !prefs.micOnJoin })}
            />
            <Toggle
              on={prefs.camOnJoin}
              icon={VideoCamera}
              off={VideoCameraSlash}
              label={prefs.camOnJoin ? "entrar com a câmera desligada" : "entrar com a câmera ligada"}
              onClick={() => setPrefs({ camOnJoin: !prefs.camOnJoin })}
            />
            {prefs.micOnJoin && <LevelBars level={level} bars={18} className="ml-auto h-4 w-24" />}
          </div>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-2 text-[13px] font-medium">
          Câmera
          <Select value={prefs.cam ?? ""} onChange={(e) => setPrefs({ cam: e.target.value || null })}>
            <option value="">Câmera padrão</option>
            {devices.cams.map((d, i) => (
              <option key={d.deviceId} value={d.deviceId}>
                {deviceLabel(d, i, "câmera")}
              </option>
            ))}
          </Select>
        </label>
        <label className="grid gap-2 text-[13px] font-medium">
          Microfone
          <Select value={prefs.mic ?? ""} onChange={(e) => setPrefs({ mic: e.target.value || null })}>
            <option value="">Microfone padrão</option>
            {devices.mics.map((d, i) => (
              <option key={d.deviceId} value={d.deviceId}>
                {deviceLabel(d, i, "microfone")}
              </option>
            ))}
          </Select>
        </label>
      </div>
      <Button tone="primary" size="lg" wide icon={VideoCamera} onClick={onJoin} autoFocus>
        Entrar na call
      </Button>
    </div>
  );
}
