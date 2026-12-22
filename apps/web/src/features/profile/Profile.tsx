import type { User } from "@connect/shared";
import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Avatar } from "../../components/Avatar";
import { Input } from "../../components/Field";
import { PixelButton } from "../../components/PixelButton";
import { PixelDialog } from "../../components/PixelDialog";
import { api, ApiError } from "../../lib/api";
import { queryClient, sessionQuery } from "../../lib/queries";

/** O perfil: só o nome. */
export function Profile({ me, onClose }: { me: User; onClose: () => void }) {
  const [name, setName] = useState(me.name);

  const save = useMutation({
    // A cor e o personagem não aparecem mais, mas a API pede os dois: vão como já estavam.
    mutationFn: () => api.saveProfile({ name: name.trim(), clay: me.clay, outfit: me.outfit ?? null }),
    onSuccess: (user) => {
      queryClient.setQueryData(sessionQuery.queryKey, (s: Awaited<ReturnType<typeof api.session>> | undefined) => s && { ...s, user });
      onClose();
    },
  });

  return (
    <PixelDialog title="Seu perfil" width={400} onClose={onClose}>
      <form
        className="grid gap-4 overflow-y-auto px-4 pb-5"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <div className="flex items-end gap-3">
          <Avatar user={me} size="lg" />
          <label className="grid min-w-0 flex-1 gap-1 text-[12px]">
            Nome
            <Input required minLength={2} maxLength={40} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
        </div>
        {save.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {save.error instanceof ApiError ? save.error.message : "não deu pra salvar agora. tenta de novo?"}
          </p>
        )}
        <PixelButton type="submit" tone="wine" className="justify-self-start" disabled={save.isPending}>
          {save.isPending ? "Salvando..." : "Salvar"}
        </PixelButton>
      </form>
    </PixelDialog>
  );
}
