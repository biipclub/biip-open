import { isEmail } from "@connect/shared";
import { useRouter, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Input } from "../../components/Field";
import { HnPage } from "../../components/Hn";
import { PixelButton } from "../../components/PixelButton";
import { api, ApiError } from "../../lib/api";
import { trackLoginCodeSent, trackLoginCompleted } from "../../lib/posthog";
import { queryClient, sessionQuery, useMe } from "../../lib/queries";
import { CodeInput } from "./CodeInput";
import { afterLogin } from "./next";
import { keepSent, lastSent, type Sent } from "./sent";

const RESEND_MS = 60_000;

const said = (e: unknown) => (e instanceof ApiError ? e.message : "não deu pra falar com o biip club. tenta de novo?");

/** Entrar no club: email, código de 6 números e, só na primeira vez, o nome. */
export function Login() {
  const { de, email: preset } = useSearch({ from: "/entrar" });
  const router = useRouter();
  const me = useMe();
  const leaving = useRef(false);
  const ready = !!me?.onboarded;

  // Entrou (aqui ou em outra aba): segue pra onde ia.
  useEffect(() => {
    if (!ready || leaving.current) return;
    leaving.current = true;
    void router.navigate({ href: afterLogin(de), replace: true });
  }, [ready, de, router]);

  return (
    <HnPage title="Entrar">
      <section className="max-w-[340px] px-1 pt-1 pb-8">
        <LoginSteps preset={preset} />
      </section>
    </HnPage>
  );
}

/** Só os passos, pra caber na página de entrar e no modal da call. Quem mostra decide o que vem depois. */
export function LoginSteps({ preset }: { preset?: string }) {
  const me = useMe();
  const [sent, setSent] = useState<Sent | null>(lastSent);
  // Trava no passo do nome: depois de salvar, a tela não volta pro código enquanto a próxima abre.
  const [naming, setNaming] = useState(false);
  if (me && !me.onboarded && !naming) setNaming(true);

  const remember = (s: Sent | null) => {
    keepSent(s);
    setSent(s);
  };

  if (me && naming) return <NameStep suggestion={me.name === me.email?.split("@")[0] ? "" : me.name} />;
  return sent ? <CodeStep sent={sent} onSent={remember} /> : <EmailStep preset={preset} onSent={remember} />;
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
    <Step title="Entrar" text="Coloca seu email que a gente manda um código. Sem senha." problem={problem} onSubmit={send}>
      <Input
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
        keepSent(null);
      } catch (e) {
        setCode("");
        box.current?.focus();
        throw e;
      }
      // A sessão nova é o que troca a tela: pro nome ou direto pra call.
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
      <div className="flex items-center justify-between gap-4 text-[12px]">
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
    <Step title="Qual seu nome?" text="É o nome que aparece pra todo mundo no biip." problem={problem} onSubmit={save}>
      <Input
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
        Entrar
      </Submit>
    </Step>
  );
}

const LINK = "underline disabled:no-underline disabled:opacity-60 pointer-coarse:py-2";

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
      className="grid gap-3"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        onSubmit?.();
      }}
    >
      <div className="grid gap-1">
        <h1 className="text-[14px] font-bold">{title}</h1>
        <p className="text-[13px] leading-normal">{text}</p>
      </div>
      {children}
      {problem && (
        <p role="alert" className="text-[13px] text-danger">
          {problem}
        </p>
      )}
    </form>
  );
}

function Submit({ busy, disabled, children }: { busy: boolean; disabled: boolean; children: ReactNode }) {
  return (
    <PixelButton type="submit" disabled={busy || disabled} className="justify-self-start">
      {busy ? "Um segundo..." : children}
    </PixelButton>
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
