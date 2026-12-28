import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ROLES, type Member, type Role } from "@connect/shared";
import { Avatar } from "../../components/Avatar";
import { Empty } from "../../components/Empty";
import { PageHead } from "../../components/Page";
import { Input, Select } from "../../components/Field";
import { notify } from "../../components/Island";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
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
    <>
      <PageHead title="Pessoas" text={list.data && `${plural(list.data.total, "pessoa", "pessoas")} no biip club`} />
      <Input
        type="search"
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        placeholder="Nome, @ ou email"
        aria-label="Buscar pessoa"
        className="mb-4 max-w-[360px]"
      />
      <div className="card p-1.5">
        {list.isError && <Empty title="Não deu pra carregar as pessoas." />}
        {list.data && !people.length && <Empty pose="magnifier" title={`Ninguém com “${q}”.`} />}
        <ul className="grid gap-0.5">
          {people.map((p) => {
            const self = p.user.id === me?.id;
            return (
              <li key={p.user.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[16px] px-3 py-2.5 hover:bg-fill">
                <Avatar user={p.user} size="md" />
                <span className="grid min-w-0 flex-1 gap-0.5 leading-tight">
                  <b className="truncate text-[14.5px] font-semibold">{p.user.name}</b>
                  <span className="truncate text-[12.5px] text-mute">{p.email ?? `@${p.user.handle}`}</span>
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
                  <Button
                    size="sm"
                    className="w-[88px]"
                    disabled={self || change.isPending || (!p.banned && p.user.role !== "member")}
                    title={!self && p.user.role !== "member" ? "Volta pra Membro antes de banir" : undefined}
                    onClick={() => (p.banned ? change.mutate({ id: p.user.id, banned: false }) : setBanning(p))}
                  >
                    {p.banned ? "Desbanir" : "Banir"}
                  </Button>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      {people.length === PAGE && <p className="pt-3 text-[12.5px] text-mute">Mostrando {PAGE}. Busca pelo nome pra achar o resto.</p>}
      {banning && (
        <Modal title="Banir?" width={460} onClose={() => setBanning(null)}>
          <div className="grid gap-4 px-6 pb-6">
            <p className="text-[15px] leading-relaxed text-mute">
              {banning.user.name} sai da sala e não entra mais em nenhuma, até você desbanir aqui.
            </p>
            <Button
              tone="danger"
              size="lg"
              wide
              onClick={() => {
                change.mutate({ id: banning.user.id, banned: true });
                setBanning(null);
              }}
            >
              Banir {banning.user.name.split(" ")[0]}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
