import { isEmail } from "@connect/shared";
import { ArrowLeft } from "@phosphor-icons/react";
import { useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { api, ApiError } from "../../lib/api";
import { trackLoginCodeSent, trackLoginCompleted } from "../../lib/posthog";
import { queryClient, sessionQuery, useMe } from "../../lib/queries";
import { Colosseum } from "../start/Colosseum";
import { throughIris } from "../start/enter";
import { CREAM, INK, PIXEL_EDGE, PIXEL_FONT, pixelEdge } from "../start/pixel";
import { useWeather } from "../start/useWeather";
import { CodeInput } from "./CodeInput";
import { afterLogin } from "./next";
import { keepSent, lastSent, type Sent } from "./sent";

const RESEND_MS = 60_000;

const said = (e: unknown) => (e instanceof ApiError ? e.message : "não deu pra falar com o biip club. tenta de novo?");

/** Entrar no club: email, código de 6 números e, só na primeira vez, o nome. */
export function Login() {
  const { de, email: preset } = useSearch({ from: "/entrar" });
  const router = useRouter();
  const navigate = useNavigate();
  const me = useMe();
  const { weather } = useWeather();
  const [sent, setSent] = useState<Sent | null>(lastSent);
  const leaving = useRef(false);
  const ready = !!me?.onboarded;
  // Trava no passo do nome: depois de salvar, a tela não volta pro código enquanto a íris fecha.
  const [naming, setNaming] = useState(false);
  if (me && !me.onboarded && !naming) setNaming(true);

  // Entrou (aqui ou em outra aba): segue pra onde ia.
  useEffect(() => {
    if (!ready || leaving.current) return;
    leaving.current = true;
    keepSent(null);
    void throughIris(() => router.navigate({ href: afterLogin(de), replace: true }));
  }, [ready, de, router]);

  const remember = (s: Sent | null) => {
    keepSent(s);
    setSent(s);
  };

  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-[#431022] px-6 py-24" style={{ color: INK }}>
      <div className="absolute inset-0 origin-[50%_60%] scale-[1.6]">
        <Colosseum weather={weather} />
      </div>
      <div aria-hidden className="absolute inset-0 bg-[#1c0810]/20" />
      <button
        type="button"
        onClick={() => navigate({ to: "/" })}
        className="absolute top-6 left-6 z-10 flex h-11 press cursor-pointer items-center gap-2 px-4 text-[15px] font-bold"
        style={{ background: CREAM, boxShadow: PIXEL_EDGE }}
      >
        <ArrowLeft weight="bold" className="size-4" />
        Voltar
      </button>
      <section
        className="relative grid w-full max-w-[420px] gap-6 px-6 py-8 sm:px-9 sm:py-10"
        style={{ background: CREAM, boxShadow: `${pixelEdge(INK, 6)}, 0 12px 0 0 rgb(0 0 0 / 0.35)` }}
      >
        {me && naming ? (
          <NameStep suggestion={me.name === me.email?.split("@")[0] ? "" : me.name} />
        ) : sent ? (
          <CodeStep sent={sent} onSent={remember} />
        ) : (
          <EmailStep preset={preset} onSent={remember} />
        )}
      </section>
    </main>
  );
}

function EmailStep({ preset = "", onSent }: { preset?: string; onSent: (s: Sent) => void }) {
  const [email, setEmail] = useState(preset);
  const { busy, problem, run } = useAttempt();
  const auto = useRef(false);

  const send = () =>
    run(async () => {
      const to = email.trim().toLowerCase();
      // Voltou e pediu pro mesmo email em seguida: o código que já foi ainda vale.
      const last = lastSent();
      if (last?.email === to && Date.now() - last.at < RESEND_MS) return onSent(last);
      await api.sendCode(to);
      trackLoginCodeSent(to);
      onSent({ email: to, at: Date.now() });
    });

  // Link com ?email= já manda o código sozinho.
  useEffect(() => {
    if (auto.current || !isEmail(preset.trim())) return;
    auto.current = true;
    void send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Step title="Entrar na arena" text="Coloca seu email que a gente manda um código. Sem senha." problem={problem} onSubmit={send}>
      <TextInput
        type="email"
        required
        autoFocus
        autoComplete="email"
        inputMode="email"
        placeholder="seu@email.com"
        aria-label="seu email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Submit busy={busy} disabled={!email.trim()}>
        Receber código
      </Submit>
    </Step>
  );
}

function CodeStep({ sent, onSent }: { sent: Sent; onSent: (s: Sent | null) => void }) {
  const [code, setCode] = useState("");
  const { busy, problem, run, clear } = useAttempt();
  const wait = useCountdown(sent.at + RESEND_MS);
  const box = useRef<HTMLInputElement>(null);

  const enter = (value: string) =>
    run(async () => {
      try {
        const { user } = await api.enterWithCode(sent.email, value);
        trackLoginCompleted(user.id, { email: user.email, name: user.name, handle: user.handle, method: "email" });
      } catch (e) {
        setCode("");
        box.current?.focus();
        throw e;
      }
      // A sessão nova é o que troca a tela: pro nome ou direto pra arena.
      await queryClient.fetchQuery({ ...sessionQuery, staleTime: 0 });
    });

  const resend = () =>
    run(async () => {
      await api.sendCode(sent.email);
      setCode("");
      onSent({ email: sent.email, at: Date.now() });
      box.current?.focus();
    });

  return (
    <Step
      title="Olha seu email"
      text={
        <>
          Mandamos 6 números pra <b className="block font-bold wrap-anywhere">{sent.email}</b>
        </>
      }
      problem={problem}
    >
      <CodeInput
        ref={box}
        value={code}
        disabled={busy}
        wrong={!!problem}
        onChange={(v) => {
          clear();
          setCode(v);
          if (v.length === 6) void enter(v);
        }}
      />
      <div className="flex items-center justify-between gap-4 text-[14px] font-semibold">
        <button type="button" disabled={busy} onClick={() => onSent(null)} className={LINK}>
          Trocar email
        </button>
        <button type="button" disabled={busy || wait > 0} onClick={resend} className={LINK}>
          {wait > 0 ? `Reenviar em ${wait}s` : "Reenviar código"}
        </button>
      </div>
    </Step>
  );
}

function NameStep({ suggestion }: { suggestion: string }) {
  const [name, setName] = useState(suggestion);
  const { busy, problem, run } = useAttempt();

  const save = () =>
    run(async () => {
      await api.saveName(name.trim());
      await queryClient.fetchQuery({ ...sessionQuery, staleTime: 0 });
    });

  return (
    <Step title="Qual seu nome?" text="É o nome que aparece pra todo mundo na arena." problem={problem} onSubmit={save}>
      <TextInput
        required
        autoFocus
        minLength={2}
        maxLength={40}
        autoComplete="name"
        placeholder="Seu nome"
        aria-label="seu nome"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <Submit busy={busy} disabled={name.trim().length < 2}>
        Entrar na arena
      </Submit>
    </Step>
  );
}

const LINK = "cursor-pointer underline-offset-4 hover:underline disabled:cursor-default disabled:no-underline disabled:opacity-60";

function Step({
  title,
  text,
  problem,
  onSubmit,
  children,
}: {
  title: string;
  text: ReactNode;
  problem: string | null;
  onSubmit?: () => void;
  children: ReactNode;
}) {
  return (
    <form
      className="grid gap-6"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        onSubmit?.();
      }}
    >
      <div className="grid gap-2 text-center">
        <h1 className="text-[30px] leading-none font-bold sm:text-[40px]" style={{ fontFamily: PIXEL_FONT }}>
          {title}
        </h1>
        <p className="text-[16px] leading-snug font-medium text-balance">{text}</p>
      </div>
      {children}
      {problem && (
        <p role="alert" className="text-center text-[14px] font-semibold text-[#9c1c25]">
          {problem}
        </p>
      )}
    </form>
  );
}

function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className="h-14 w-full bg-[#fff4dc] px-4 text-[17px] font-medium outline-none placeholder:text-[#3b1a12]/50 focus:bg-white"
      style={{ boxShadow: pixelEdge() }}
    />
  );
}

function Submit({ busy, disabled, children }: { busy: boolean; disabled: boolean; children: ReactNode }) {
  return (
    <button
      disabled={busy || disabled}
      className="h-14 press cursor-pointer text-[18px] font-bold transition-transform enabled:hover:-translate-y-0.5 enabled:active:translate-y-1 disabled:cursor-default"
      style={{ background: "#8e2436", color: CREAM, boxShadow: PIXEL_EDGE }}
    >
      <span className={busy || disabled ? "opacity-60" : ""}>{busy ? "Um segundo..." : children}</span>
    </button>
  );
}

/** Uma ação por vez, com o erro dela na tela. */
function useAttempt() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setProblem(null);
    try {
      await work();
    } catch (e) {
      setProblem(said(e));
    } finally {
      setBusy(false);
    }
  };
  return { busy, problem, run, clear: () => setProblem(null) };
}

/** Segundos que faltam até `end`. */
function useCountdown(end: number) {
  const left = () => Math.max(0, Math.ceil((end - Date.now()) / 1000));
  const [seconds, setSeconds] = useState(left);
  useEffect(() => {
    setSeconds(left());
    const t = setInterval(() => setSeconds(left()), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [end]);
  return seconds;
}
