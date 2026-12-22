import { BARE, WARDROBE, type Outfit, type OutfitSlot, type User } from "@connect/shared";
import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { CLAY, CLAYS } from "../../components/clay";
import { Character } from "../../components/Character";
import { PixelButton } from "../../components/PixelButton";
import { PixelDialog } from "../../components/PixelDialog";
import { api, ApiError } from "../../lib/api";
import { queryClient, sessionQuery } from "../../lib/queries";
import { CREAM, INK, pixelEdge } from "../start/pixel";
import { COLOR, PIECES, SLOTS } from "./pieces";

/** O perfil: o nome e o personagem, com tudo mudando na hora no palco. */
export function Profile({ me, onClose }: { me: User; onClose: () => void }) {
  const [name, setName] = useState(me.name);
  const [clay, setClay] = useState(me.clay);
  const [outfit, setOutfit] = useState<Outfit>(me.outfit ?? BARE);
  const [photo, setPhoto] = useState(!me.outfit && !!me.avatarUrl);
  const [slot, setSlot] = useState<OutfitSlot>("head");

  const save = useMutation({
    mutationFn: () => api.saveProfile({ name: name.trim(), clay, outfit: photo ? null : outfit }),
    onSuccess: (user) => {
      queryClient.setQueryData(sessionQuery.queryKey, (s: Awaited<ReturnType<typeof api.session>> | undefined) => s && { ...s, user });
      onClose();
    },
  });

  const wear = (next: Outfit) => {
    setPhoto(false);
    setOutfit(next);
  };
  const options = [undefined, ...WARDROBE[slot]];

  return (
    <PixelDialog title="Seu perfil" width={760} onClose={onClose}>
      <form
        className="grid min-h-0 grid-rows-[minmax(0,1fr)_auto]"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <div className="grid content-start gap-6 overflow-y-auto px-5 pt-2 pb-6 sm:min-h-[488px] sm:grid-cols-[232px_minmax(0,1fr)] sm:px-7">
          <div className="grid content-start gap-5">
            <div
              className="grid h-[196px] place-items-center overflow-hidden sm:h-[232px]"
              style={{ background: "linear-gradient(#6d2138 0 72%, #3b1a12 72% 74%, #f4c58c 74%)", boxShadow: pixelEdge() }}
            >
              {photo ? (
                <img src={me.avatarUrl!} alt="Sua foto" className="size-32 object-cover" style={{ boxShadow: pixelEdge() }} />
              ) : (
                <Character outfit={outfit} clay={clay} className="w-[176px] sm:w-[208px]" />
              )}
            </div>
            <div role="group" aria-label="Cor" className="flex justify-between px-[3px]">
              {CLAYS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={COLOR[c]}
                  title={COLOR[c]}
                  aria-pressed={clay === c}
                  onClick={() => {
                    setPhoto(false);
                    setClay(c);
                  }}
                  className="size-6 cursor-pointer transition-transform hover:-translate-y-0.5"
                  style={{
                    background: CLAY[c],
                    boxShadow: clay === c ? `inset 0 0 0 4px ${CREAM}, ${pixelEdge("#8e2436", 4)}` : pixelEdge(INK, 3),
                  }}
                />
              ))}
            </div>
            <label className="grid gap-2 text-[14px] font-bold">
              Nome
              <input
                required
                minLength={2}
                maxLength={40}
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 w-full bg-[#fff4dc] px-3 text-[16px] font-medium outline-none focus:bg-white"
                style={{ boxShadow: pixelEdge(INK, 3) }}
              />
            </label>
            {me.avatarUrl && !photo && (
              <PixelButton size="sm" onClick={() => setPhoto(true)}>
                Usar minha foto
              </PixelButton>
            )}
          </div>

          <div className="grid content-start gap-5">
            <div role="group" aria-label="O que mudar" className="flex flex-wrap gap-x-3 gap-y-3 px-[3px]">
              {SLOTS.map((s) => (
                <PixelButton
                  key={s.slot}
                  size="sm"
                  tone={slot === s.slot ? "wine" : "cream"}
                  aria-pressed={slot === s.slot}
                  onClick={() => setSlot(s.slot)}
                >
                  {s.label}
                </PixelButton>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-4 px-[3px]">
              {options.map((piece) => {
                const look = { ...outfit, [slot]: piece } as Outfit;
                const on = !photo && outfit[slot] === piece;
                const label = piece ? (PIECES[slot] as Record<string, string>)[piece]! : "Nada";
                return (
                  <button
                    key={piece ?? "nada"}
                    type="button"
                    aria-pressed={on}
                    onClick={() => wear(look)}
                    className="grid cursor-pointer justify-items-center gap-1 px-1 pt-1 pb-2 transition-transform hover:-translate-y-0.5"
                    style={{ background: on ? "#f0b445" : "#5a1c30", color: on ? INK : CREAM, boxShadow: pixelEdge(INK, 3) }}
                  >
                    <Character outfit={look} clay={clay} className="w-full max-w-[112px]" />
                    <span className="text-center text-[13px] leading-tight font-bold">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-4 border-t-4 border-[#3b1a12]/15 px-5 pt-4 pb-5 sm:px-7">
          {save.isError && (
            <p role="alert" className="mr-auto text-[14px] font-semibold text-[#9c1c25]">
              {save.error instanceof ApiError ? save.error.message : "não deu pra salvar agora. tenta de novo?"}
            </p>
          )}
          <PixelButton type="submit" tone="wine" disabled={save.isPending}>
            {save.isPending ? "Salvando..." : "Salvar"}
          </PixelButton>
        </footer>
      </form>
    </PixelDialog>
  );
}
