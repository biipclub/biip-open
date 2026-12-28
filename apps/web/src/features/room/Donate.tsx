import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useSearch } from "@tanstack/react-router";
import { ChatCircleText, CheckCircle, Copy, ImageSquare, LockSimple, Microphone, X } from "@phosphor-icons/react";
import {
  DONATION_MIN,
  maskCpf,
  SPONSOR_MINUTES,
  sponsorPrice,
  validCpf,
  validPhone,
  type DonationCheckout,
  type DonationKind,
  isEmail,
} from "@connect/shared";
import { api, ApiError } from "../../lib/api";
import { fit } from "../../lib/picture";
import { Input, TextArea } from "../../components/Field";
import { GooeyTabs } from "../../components/myui/gooey-tabs/gooey-tabs";
import "./donate.css";

const money = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const chip = (cents: number) => `R$ ${cents / 100}`;

const KINDS: { kind: DonationKind; icon: typeof Microphone; title: string; text: string }[] = [
  {
    kind: "question",
    icon: ChatCircleText,
    title: "Mandar pergunta",
    text: `A pergunta aparece na tela da call. A partir de ${money(DONATION_MIN.question)}.`,
  },
  {
    kind: "pitch",
    icon: Microphone,
    title: "Fazer meu pitch",
    text: `Pede pro Daniel te chamar pro pitch, com seu banner e site. A partir de ${money(DONATION_MIN.pitch)}.`,
  },
];

const CHIPS: Record<DonationKind, number[]> = {
  question: [500, 1000, 2000, 5000],
  pitch: [1000, 2000, 5000, 10000],
  sponsor: [],
};

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("não consegui ler essa imagem"));
    reader.readAsDataURL(blob);
  });

interface Prefill {
  name: string;
  email: string;
}

/** O checkout aberto e, no pitch, o banner que só sobe pro servidor depois do Pix pago. */
type Started = DonationCheckout & { banner?: string | null };

function Form({ room, prefill, onDone }: { room: string; prefill?: Prefill; onDone: (c: Started) => void }) {
  const [kind, setKind] = useState<DonationKind>("question");
  const [amount, setAmount] = useState(String(DONATION_MIN.question / 100));
  const [form, setForm] = useState({
    name: prefill?.name ?? "",
    email: prefill?.email ?? "",
    whatsapp: "",
    taxId: "",
    message: "",
    site: "",
  });
  const [banner, setBanner] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: key === "taxId" ? maskCpf(e.target.value) : e.target.value }));
  const cents = Math.round(Number(amount.replace(",", ".")) * 100);
  const min = DONATION_MIN[kind];
  const ok =
    Number.isFinite(cents) &&
    cents >= min &&
    form.name.trim().length >= 2 &&
    isEmail(form.email.trim()) &&
    validPhone(form.whatsapp) &&
    validCpf(form.taxId) &&
    (kind === "question" ? form.message.trim().length >= 3 : form.site.trim().length >= 4);
  const create = useMutation({ mutationFn: api.donate, onSuccess: (c) => onDone({ ...c, banner: kind === "pitch" ? banner : null }) });
  const pick = (k: DonationKind) => {
    setKind(k);
    if (cents < DONATION_MIN[k] || !Number.isFinite(cents)) setAmount(String(DONATION_MIN[k] / 100));
  };

  const body = (
    <div className="grid gap-4">
      <p className="text-[13px] leading-snug text-mute">{KINDS.find((k) => k.kind === kind)?.text}</p>
      <div className="grid gap-2">
        <span className="text-[13px] font-medium">Valor do Pix</span>
        <div className="flex flex-wrap gap-2">
          {CHIPS[kind].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setAmount(String(c / 100))}
              className={`h-10 press rounded-full px-4 text-[14px] font-semibold ring-1 transition-colors ${cents === c ? "bg-accent/15 text-accent-ink ring-accent" : "bg-well ring-line hover:bg-fill"}`}
            >
              {chip(c)}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 rounded-[14px] bg-well px-4 ring-1 ring-line">
          <span className="text-[15px] text-mute">R$</span>
          <input
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d,.]/g, ""))}
            aria-label="Outro valor"
            className="h-12 min-w-0 flex-1 bg-transparent text-[16px] font-semibold outline-none"
          />
        </label>
        {Number.isFinite(cents) && cents > 0 && cents < min && (
          <span className="text-[12.5px] text-danger">
            Mínimo de {money(min)} pra {kind === "pitch" ? "pitch" : "pergunta"}.
          </span>
        )}
      </div>

      {kind === "question" ? (
        <label className="grid gap-1.5 text-[13px] font-medium">
          Sua pergunta
          <TextArea
            rows={3}
            maxLength={280}
            placeholder="O que você quer perguntar pra call?"
            value={form.message}
            onChange={set("message")}
          />
          <span className="text-right text-[11.5px] font-normal text-faint">{form.message.length}/280</span>
        </label>
      ) : (
        <>
          <label className="grid gap-1.5 text-[13px] font-medium">
            Site do seu projeto
            <Input type="url" inputMode="url" placeholder="seuprojeto.com" value={form.site} onChange={set("site")} />
          </label>
          <div className="grid gap-1.5 text-[13px] font-medium">
            Banner (opcional)
            {banner ? (
              <div className="relative">
                <img src={banner} alt="Seu banner" className="max-h-40 w-full rounded-[14px] bg-well object-contain" />
                <button
                  type="button"
                  onClick={() => setBanner(null)}
                  aria-label="tirar o banner"
                  className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-black/60 text-white"
                >
                  <X size={14} weight="bold" />
                </button>
              </div>
            ) : (
              <label className="flex h-20 cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-dashed border-line bg-well text-[13px] font-normal text-mute hover:bg-fill">
                <ImageSquare size={20} /> Escolher imagem
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    setBannerError(null);
                    try {
                      const small = await fit(file);
                      if (small.size > 5 * 1024 * 1024) throw new Error("imagem grande demais (máx. 5 MB)");
                      setBanner(await toDataUrl(small));
                    } catch (err) {
                      setBannerError((err as Error).message);
                    }
                  }}
                />
              </label>
            )}
            {bannerError && <span className="text-[12.5px] font-normal text-danger">{bannerError}</span>}
          </div>
        </>
      )}

      <div className="grid gap-2.5">
        <Input autoComplete="name" placeholder="Seu nome" value={form.name} onChange={set("name")} aria-label="Seu nome" />
        <Input
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="seu@email.com"
          value={form.email}
          onChange={set("email")}
          aria-label="Seu e-mail"
        />
        <div className="grid grid-cols-2 gap-2.5">
          <Input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(11) 99999-9999"
            value={form.whatsapp}
            onChange={set("whatsapp")}
            aria-label="Seu WhatsApp"
          />
          <Input inputMode="numeric" autoComplete="off" placeholder="CPF" value={form.taxId} onChange={set("taxId")} aria-label="Seu CPF" />
        </div>
        <p className="text-[11.5px] text-faint">O Pix sai no seu nome. O CPF só vai pro pagamento, a gente não guarda.</p>
      </div>

      {create.isError && (
        <p role="alert" className="rounded-[14px] bg-burn-soft px-4 py-3 text-[13px] text-burn">
          {create.error instanceof ApiError ? create.error.message : "Não deu pra continuar agora. Tenta de novo."}
        </p>
      )}

      <button
        type="submit"
        disabled={!ok || create.isPending}
        className="flex h-12 press items-center justify-center gap-2 rounded-full bg-accent text-[15px] font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-50"
      >
        {create.isPending ? (
          <span className="loading loading-sm loading-dots" />
        ) : (
          `Gerar Pix de ${Number.isFinite(cents) && cents >= min ? money(cents) : money(min)}`
        )}
      </button>
    </div>
  );

  return (
    <form
      className="grid"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok || create.isPending) return;
        create.mutate({
          room,
          kind,
          amount: cents,
          name: form.name.trim(),
          email: form.email.trim(),
          whatsapp: form.whatsapp.trim(),
          taxId: form.taxId,
          message: form.message.trim(),
          site: form.site.trim(),
        });
      }}
    >
      <GooeyTabs
        value={kind === "question" ? 0 : 1}
        onChange={(i) => pick(KINDS[i].kind)}
        surface="var(--card)"
        line="var(--line-strong)"
        tabHeight={58}
        padding="clamp(16px, 4vw, 24px)"
        tabs={KINDS.map(({ kind: k, icon: Icon, title }) => ({
          label: title,
          title: (
            <span className="flex items-center justify-center gap-2 px-2 text-[14px] font-semibold">
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-full ${kind === k ? "bg-accent text-on-accent" : "bg-fill text-mute"}`}
              >
                <Icon weight="fill" className="size-4" />
              </span>
              <span className="truncate">{title}</span>
            </span>
          ),
          content: body,
        }))}
      />
    </form>
  );
}

function Pay({
  initial,
  card,
  again,
  paid = "Seu Pix já apareceu na tela da call. Valeu demais!",
}: {
  initial: Started;
  card: string;
  again: () => void;
  paid?: string;
}) {
  const [copied, setCopied] = useState(false);
  const status = useQuery({
    queryKey: ["donate", initial.id],
    queryFn: () => api.donateStatus(initial.id),
    initialData: initial,
    refetchInterval: (query) => (query.state.data && !["PENDING", "CREATING"].includes(query.state.data.status) ? false : 4000),
  });
  const current = status.data ?? initial;
  const paidNow = current.status === "PAID";
  // Banner do pitch: sobe uma vez, só agora que o Pix caiu, com o token que só este checkout recebeu.
  const { id, bannerToken, banner } = initial;
  useEffect(() => {
    if (paidNow && bannerToken && banner) api.donateBanner(id, bannerToken, banner).catch(() => {});
  }, [paidNow, id, bannerToken, banner]);

  if (paidNow)
    return (
      <div className={`${card} grid justify-items-center gap-4 py-4 text-center`}>
        <CheckCircle size={46} weight="duotone" className="text-live" />
        <h3 className="text-[22px] font-semibold">Pix recebido!</h3>
        <p className="text-[14px] leading-relaxed text-mute">{paid}</p>
        <button
          onClick={again}
          className="flex h-11 items-center justify-center rounded-full bg-fill px-5 text-[14px] font-semibold hover:bg-fill-hover"
        >
          Mandar outro
        </button>
      </div>
    );

  if (["EXPIRED", "CANCELLED", "FAILED", "REFUNDED", "UNDER_DISPUTE"].includes(current.status))
    return (
      <div className={`${card} grid justify-items-center gap-4 py-4 text-center`}>
        <LockSimple size={40} weight="duotone" className="text-mute" />
        <h3 className="text-[20px] font-semibold">Esse Pix expirou.</h3>
        <button
          onClick={again}
          className="flex h-11 items-center justify-center rounded-full bg-fill px-5 text-[14px] font-semibold hover:bg-fill-hover"
        >
          Gerar outro Pix
        </button>
      </div>
    );

  return (
    <div className={`${card} grid gap-4`}>
      <div className="grid justify-items-center gap-1 text-center">
        <span className="rounded-full bg-accent-soft px-3 py-1 text-[12px] font-semibold text-accent-ink">{money(current.amount)}</span>
        <h3 className="mt-1 text-[20px] font-semibold">Pague com Pix</h3>
        <p className="text-[13px] text-mute">Assim que cair, aparece na tela da call.</p>
      </div>
      {current.pixImage && /^data:image\/png;base64,/.test(current.pixImage) && (
        <img src={current.pixImage} alt="QR Code do Pix" className="mx-auto size-[220px] rounded-[16px] bg-white p-3" />
      )}
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(current.pixCode ?? "");
            setCopied(true);
          } catch {
            /* ignore */
          }
        }}
        className="flex h-11 w-full press items-center justify-center gap-2 rounded-full bg-accent text-[14px] font-semibold text-on-accent hover:bg-accent-hover"
      >
        <Copy size={17} weight="bold" />
        {copied ? "Código copiado" : "Copiar código Pix"}
      </button>
      <p role="status" className="text-center text-[12.5px] text-mute">
        Aguardando o pagamento…
      </p>
    </div>
  );
}

export function DonateFlow({ room, prefill, bare = false }: { room: string; prefill?: Prefill; bare?: boolean }) {
  const [checkout, setCheckout] = useState<Started | null>(null);
  const card = bare ? "rounded-[24px] p-5 ring-[1.5px] ring-line-strong" : "grupo-card";
  return checkout ? (
    <Pay initial={checkout} card={card} again={() => setCheckout(null)} />
  ) : (
    <Form room={room} prefill={prefill} onDone={setCheckout} />
  );
}

type Taken = { amount: number; minutes: number | null } | null;

function SponsorForm({
  room,
  prefill,
  preview,
  current,
  onDone,
}: {
  room: string;
  prefill?: Prefill;
  preview: (p: { name: string; site: string; by: string; minutes: number }) => React.ReactNode;
  current: Taken;
  onDone: (c: DonationCheckout) => void;
}) {
  const [minutes, setMinutes] = useState<number>(SPONSOR_MINUTES[0]);
  const amount = sponsorPrice(minutes, current);
  const [form, setForm] = useState({
    project: "",
    site: "",
    name: prefill?.name ?? "",
    email: prefill?.email ?? "",
    whatsapp: "",
    taxId: "",
  });
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: key === "taxId" ? maskCpf(e.target.value) : e.target.value }));
  const ok =
    form.project.trim().length >= 2 &&
    form.site.trim().length >= 4 &&
    form.name.trim().length >= 2 &&
    isEmail(form.email.trim()) &&
    validPhone(form.whatsapp) &&
    validCpf(form.taxId);
  const create = useMutation({ mutationFn: api.donate, onSuccess: onDone });
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok || create.isPending) return;
        create.mutate({
          room,
          kind: "sponsor",
          amount,
          name: form.name.trim(),
          email: form.email.trim(),
          whatsapp: form.whatsapp.trim(),
          taxId: form.taxId,
          message: form.project.trim(),
          site: form.site.trim(),
          minutes,
        });
      }}
    >
      {preview({ name: form.project.trim(), site: form.site.trim(), by: form.name.trim().split(" ")[0], minutes })}
      <div className="grid gap-2.5 sm:grid-cols-2">
        <label className="grid gap-1.5 text-[13px] font-medium">
          Nome do projeto
          <Input maxLength={60} placeholder="Tapa" value={form.project} onChange={set("project")} />
        </label>
        <label className="grid gap-1.5 text-[13px] font-medium">
          Site
          <Input type="url" inputMode="url" placeholder="seuprojeto.com" value={form.site} onChange={set("site")} />
        </label>
      </div>
      <div className="grid gap-2">
        <span className="text-[13px] font-medium">Quanto tempo na tela</span>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {SPONSOR_MINUTES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMinutes(m)}
              aria-pressed={minutes === m}
              className={`grid h-14 press content-center justify-items-center rounded-[16px] ring-[1.5px] transition-colors ${minutes === m ? "bg-accent/15 text-accent-ink ring-accent" : "bg-well ring-line hover:bg-fill"}`}
            >
              <b className="text-[15px] leading-none font-bold">{m} min</b>
              <span className="mt-1 text-[11.5px] font-semibold opacity-75">{chip(sponsorPrice(m, current))}</span>
            </button>
          ))}
        </div>
        <span className="text-[12px] text-faint">
          {current
            ? "O slot tem dono agora. Pagando o dobro, seu projeto entra na hora no lugar dele."
            : "Um slot só por call. Depois do tempo ele volta a ficar livre."}
        </span>
      </div>
      <div className="grid gap-2.5">
        <Input autoComplete="name" placeholder="Seu nome" value={form.name} onChange={set("name")} aria-label="Seu nome" />
        <Input
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="seu@email.com"
          value={form.email}
          onChange={set("email")}
          aria-label="Seu e-mail"
        />
        <div className="grid grid-cols-2 gap-2.5">
          <Input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(11) 99999-9999"
            value={form.whatsapp}
            onChange={set("whatsapp")}
            aria-label="Seu WhatsApp"
          />
          <Input inputMode="numeric" autoComplete="off" placeholder="CPF" value={form.taxId} onChange={set("taxId")} aria-label="Seu CPF" />
        </div>
        <p className="text-[11.5px] text-faint">O Pix sai no seu nome. O CPF só vai pro pagamento, a gente não guarda.</p>
      </div>
      {create.isError && (
        <p role="alert" className="rounded-[14px] bg-burn-soft px-4 py-3 text-[13px] text-burn">
          {create.error instanceof ApiError ? create.error.message : "Não deu pra continuar agora. Tenta de novo."}
        </p>
      )}
      <button
        type="submit"
        disabled={!ok || create.isPending}
        className="flex h-12 press items-center justify-center gap-2 rounded-full bg-accent text-[15px] font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-50"
      >
        {create.isPending ? (
          <span className="loading loading-sm loading-dots" />
        ) : (
          `${current ? "Tomar" : "Pegar"} o slot por ${money(amount)}`
        )}
      </button>
    </form>
  );
}

export function SponsorFlow({
  room,
  prefill,
  preview,
  current,
}: {
  room: string;
  prefill?: Prefill;
  preview: (p: { name: string; site: string; by: string; minutes: number }) => React.ReactNode;
  current: Taken;
}) {
  const [checkout, setCheckout] = useState<DonationCheckout | null>(null);
  return checkout ? (
    <Pay
      initial={checkout}
      card="rounded-[24px] p-5 ring-[1.5px] ring-line-strong"
      again={() => setCheckout(null)}
      paid="Seu projeto já está no slot de sponsor da call. Valeu demais!"
    />
  ) : (
    <SponsorForm room={room} prefill={prefill} preview={preview} current={current} onDone={setCheckout} />
  );
}

/** Quem escaneou o QR na call: manda uma pergunta ou pede um pitch, e paga no Pix. */
export function Donate() {
  const { sala } = useSearch({ strict: false }) as { sala?: string };
  // Sem ?sala=, o Pix vai pra sala ao vivo mais cheia (a principal pode estar fora do ar).
  const live = useQuery({ queryKey: ["donate", "live"], queryFn: api.rooms, enabled: !sala });
  const room = sala || (live.data ? (live.data.find((r) => r.live)?.id ?? "principal") : live.isError ? "principal" : null);
  const info = useQuery({ queryKey: ["donate", "room", room], queryFn: () => api.donateRoom(room!), enabled: !!room, retry: 1 });
  useEffect(() => {
    document.title = "Manda um Pix pra call — biip club";
  }, []);
  return (
    <div className="directory-lp">
      <main className="grupo-center">
        <div className="grid w-full max-w-[520px] gap-5">
          <div className="grid justify-items-center gap-2 text-center">
            <img src="/biipo/phone.webp" alt="" className="h-24 w-auto" />
            <h1 className="text-[26px] leading-tight font-semibold tracking-tight">Manda seu Pix pra call</h1>
            <p className="text-[14px] text-mute">
              {info.data ? (
                <>
                  Vai aparecer na tela de <b className="text-text">{info.data.title}</b>.
                </>
              ) : (
                "Sua pergunta ou pitch aparece na tela da call ao vivo."
              )}
            </p>
          </div>
          {info.isError ? (
            <div className="grupo-card text-center text-[14px] text-mute">Essa sala não existe mais.</div>
          ) : (
            room && <DonateFlow room={room} />
          )}
        </div>
      </main>
    </div>
  );
}
