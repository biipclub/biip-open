import type { User } from "@connect/shared";
import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Avatar } from "../../components/Avatar";
import { Input } from "../../components/Field";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { api, ApiError } from "../../lib/api";
import { queryClient, sessionQuery } from "../../lib/queries";

/** O perfil: só o nome. */
export function Profile({ me, onClose }: { me: User; onClose: () => void }) {
  const [name, setName] = useState(me.name);

  const save = useMutation({
    // Aqui só muda o nome, mas a API pede os dois: vão como já estavam.
    mutationFn: () => api.saveProfile({ name: name.trim(), clay: me.clay, outfit: me.outfit ?? null }),
    onSuccess: (user) => {
      queryClient.setQueryData(sessionQuery.queryKey, (s: Awaited<ReturnType<typeof api.session>> | undefined) => s && { ...s, user });
      onClose();
    },
  });

  return (
    <Modal title="Seu perfil" width={400} onClose={onClose}>
      <form
        className="grid gap-4 overflow-y-auto px-6 pb-6"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <div className="flex items-end gap-4">
          <Avatar user={me} size="lg" />
          <label className="grid min-w-0 flex-1 gap-2 text-[13px] font-medium">
            Nome
            <Input required minLength={2} maxLength={40} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
        </div>
        {save.isError && (
          <p role="alert" className="rounded-[14px] bg-burn-soft px-4 py-3 text-[13px] text-burn">
            {save.error instanceof ApiError ? save.error.message : "não deu pra salvar agora. tenta de novo?"}
          </p>
        )}
        <Button type="submit" tone="primary" size="lg" wide busy={save.isPending}>
          Salvar
        </Button>
      </form>
    </Modal>
  );
}
