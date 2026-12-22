import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ROLES, type Member, type Role } from "@connect/shared";
import { Input, Select } from "../../components/Field";
import { notify } from "../../components/Island";
import { PixelButton } from "../../components/PixelButton";
import { PixelDialog } from "../../components/PixelDialog";
import { api } from "../../lib/api";
import { plural } from "../../lib/format";
import { keys, queryClient, useMe } from "../../lib/queries";

const ROLE: Record<Role, string> = { member: "Membro", host: "Host", moderator: "Moderação", admin: "Admin" };
const PAGE = 60;

/** Quem tem conta: achar, mudar a função e banir. */
export function People() {
  const me = useMe();
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [banning, setBanning] = useState<Member | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setQ(typed.trim()), 300);
    return () => clearTimeout(timer);
  }, [typed]);
  const list = useQuery({ queryKey: keys.members(q), queryFn: () => api.members(q), placeholderData: (old) => old });
  const change = useMutation({
    mutationFn: ({ id, ...body }: { id: string; role?: Role; banned?: boolean }) => api.setMember(id, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["mod", "bans"] });
      notify("salvo", "ok");
    },
    onError: (e) => notify(e.message, "warn"),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["members"] }),
  });
  const people = list.data?.people ?? [];
  return (
    <div className="overflow-y-auto px-3 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full max-w-[300px]">
          <Input
            type="search"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Nome, @ ou email"
            aria-label="Buscar pessoa"
          />
        </div>
        {list.data && <span className="text-[11px] text-mute">{plural(list.data.total, "pessoa", "pessoas")} no biip.club</span>}
      </div>
      {list.isError && <p className="mt-4 text-[13px]">Não deu pra carregar as pessoas.</p>}
      {list.data && !people.length && <p className="mt-4 text-[13px]">Ninguém com “{q}”.</p>}
      <ul className="mt-4 grid">
        {people.map((p) => {
          const self = p.user.id === me?.id;
          return (
            <li key={p.user.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line py-1.5">
              <span className="grid min-w-0 flex-1 gap-0.5 leading-tight">
                <span className="truncate text-[13px]">{p.user.name}</span>
                <span className="truncate text-[11px] text-mute">{p.email ?? `@${p.user.handle}`}</span>
              </span>
              <span className="flex items-center gap-2 max-sm:w-full">
                {/* A caixa do campo ocupa a largura toda: quem limita é este span. */}
                <span className="w-[150px] max-sm:flex-1">
                  <Select
                    value={p.user.role}
                    disabled={self || p.banned || change.isPending}
                    aria-label={`Função de ${p.user.name}`}
                    onChange={(e) => change.mutate({ id: p.user.id, role: e.target.value as Role })}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE[r]}
                      </option>
                    ))}
                  </Select>
                </span>
                <PixelButton
                  size="sm"
                  className="w-[88px]"
                  disabled={self || change.isPending || (!p.banned && p.user.role !== "member")}
                  title={!self && p.user.role !== "member" ? "Volta pra Membro antes de banir" : undefined}
                  onClick={() => (p.banned ? change.mutate({ id: p.user.id, banned: false }) : setBanning(p))}
                >
                  {p.banned ? "Desbanir" : "Banir"}
                </PixelButton>
              </span>
            </li>
          );
        })}
      </ul>
      {people.length === PAGE && <p className="pt-3 text-[11px] text-mute">Mostrando {PAGE}. Busca pelo nome pra achar o resto.</p>}
      {banning && (
        <PixelDialog title="Banir?" width={460} onClose={() => setBanning(null)}>
          <div className="grid gap-4 px-4 pb-5">
            <p className="text-[13px] leading-normal">
              {banning.user.name} sai da sala e não entra mais em nenhuma, até você desbanir aqui.
            </p>
            <PixelButton
              tone="wine"
              className="justify-self-start"
              onClick={() => {
                change.mutate({ id: banning.user.id, banned: true });
                setBanning(null);
              }}
            >
              Banir {banning.user.name.split(" ")[0]}
            </PixelButton>
          </div>
        </PixelDialog>
      )}
    </div>
  );
}
