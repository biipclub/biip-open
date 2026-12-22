import { useEffect, useRef, useState } from "react";
import type { User } from "@connect/shared";
import { Avatar } from "../../components/Avatar";
import { Select } from "../../components/Field";
import { Pipes, TextButton } from "../../components/Hn";
import { LevelBars } from "../../components/LevelBars";
import { PixelButton } from "../../components/PixelButton";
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
    <div className="grid gap-3 text-[13px] leading-normal">
      <p>Libera a câmera e o microfone pra participar. O navegador vai pedir a permissão.</p>
      {error && (
        <p role="alert" className="text-danger">
          {error === "denied"
            ? "O navegador bloqueou. Libera no cadeado ao lado do endereço e tenta de novo."
            : "Não achamos câmera nem microfone neste aparelho."}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <PixelButton tone="wine" onClick={allow} autoFocus disabled={busy}>
          {busy ? "Esperando você liberar..." : error ? "Tentar de novo" : "Liberar câmera e microfone"}
        </PixelButton>
        <TextButton onClick={without} className="text-[12px] underline">
          entrar sem os dois
        </TextButton>
      </div>
    </div>
  );
}

function Toggle({ on, onClick, name, off }: { on: boolean; onClick: () => void; name: string; off: string }) {
  return (
    <TextButton onClick={onClick} aria-pressed={on}>
      {name}: <b className={on ? "text-live" : "text-danger"}>{on ? off.replace("des", "") : off}</b>
    </TextButton>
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
      <div>
        <div className="relative aspect-video border border-line-strong bg-well">
          {camOn ? (
            <video ref={video} autoPlay playsInline muted className="absolute inset-0 size-full -scale-x-100 object-cover" />
          ) : (
            <div className="grid h-full content-center justify-items-center gap-3 px-6 text-center">
              <Avatar user={me} size="xl" />
              <p className="max-w-[34ch] text-[12px] text-mute">
                {error === "denied"
                  ? "O navegador bloqueou a câmera. Libera no cadeado ao lado do endereço."
                  : "Câmera desligada. Você entra só com o seu nome."}
              </p>
            </div>
          )}
        </div>
        <div className="flex items-center gap-3 pt-2 text-[13px]">
          <Pipes>
            <Toggle on={prefs.micOnJoin} name="microfone" off="desligado" onClick={() => setPrefs({ micOnJoin: !prefs.micOnJoin })} />
            <Toggle on={prefs.camOnJoin} name="câmera" off="desligada" onClick={() => setPrefs({ camOnJoin: !prefs.camOnJoin })} />
          </Pipes>
          {prefs.micOnJoin && <LevelBars level={level} bars={18} className="ml-auto h-3 w-24" />}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-[12px]">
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
        <label className="grid gap-1 text-[12px]">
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
      <PixelButton tone="wine" onClick={onJoin} autoFocus className="justify-self-start">
        Entrar na call
      </PixelButton>
    </div>
  );
}
