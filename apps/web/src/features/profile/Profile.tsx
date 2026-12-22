import { BARE, WARDROBE, type Outfit, type OutfitSlot, type User } from "@connect/shared";
import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Art } from "../../components/Art";
import { Character } from "../../components/Character";
import { CLAY, CLAYS } from "../../components/clay";
import { notify } from "../../components/Island";
import type { ArtName } from "../../components/pixelArt";
import { PixelButton } from "../../components/PixelButton";
import { PixelDialog } from "../../components/PixelDialog";
import { ApiError } from "../../lib/api";
import { COLOR, PIECES, SLOTS } from "./pieces";
import { Podium } from "./Podium";
import { saveMe } from "./save";

const ICON: Record<OutfitSlot, ArtName> = { head: "coroa", clothes: "tunica", cape: "capa", hand: "espada", shield: "escudo" };
const NAME_MAX = 40;

const any = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;

export function Profile({ me, onClose }: { me: User; onClose: () => void }) {
  const [name, setName] = useState(me.name);
  const [clay, setClay] = useState(me.clay);
  const [outfit, setOutfit] = useState<Outfit>(me.outfit ?? BARE);
  const [photo, setPhoto] = useState(!me.outfit && !!me.avatarUrl);
  const [slot, setSlot] = useState<OutfitSlot>("head");

  const save = useMutation({
    mutationFn: () => saveMe({ name: name.trim(), clay, outfit: photo ? null : outfit }),
    onSuccess: () => {
      notify("perfil salvo", "ok");
      onClose();
    },
  });

  const wear = (next: Outfit) => {
    setPhoto(false);
    setOutfit(next);
  };
  const shuffle = () => {
    setClay(any(CLAYS));
    wear(Object.fromEntries(SLOTS.flatMap((s) => (Math.random() < 0.75 ? [[s.slot, any(WARDROBE[s.slot])]] : []))) as Outfit);
  };
  const options = [undefined, ...WARDROBE[slot]];

  return (
    <PixelDialog title="Seu perfil" icon={<Art name="torre" live />} themed width={860} onClose={onClose}>
      <form
        className="grid min-h-0 grid-rows-[minmax(0,1fr)_auto]"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <div className="grid content-start gap-7 overflow-y-auto px-5 pt-2 pb-6 sm:min-h-[500px] sm:grid-cols-[280px_minmax(0,1fr)] sm:px-7">
          <div className="grid content-start gap-5">
            <label className="grid gap-2.5 px-1">
              <span className="flex items-baseline justify-between">
                <span className="pix text-[24px] leading-none">Seu nome</span>
                <span className="text-[12px] font-semibold tabular opacity-60">
                  {name.length}/{NAME_MAX}
                </span>
              </span>
              <span className="relative block">
                <input
                  required
                  minLength={2}
                  maxLength={NAME_MAX}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="skin skin-field h-12 w-full bg-transparent pr-12 pl-4 text-[17px] font-semibold outline-none"
                />
                <Art name="lapis" className="pointer-events-none absolute top-1/2 right-2.5 my-0 -translate-y-1/2" />
              </span>
            </label>
            <Podium outfit={outfit} clay={clay} photo={photo ? me.avatarUrl : null} className="mx-1 h-[220px] sm:h-[252px]" />
            <div role="group" aria-label="Cor" className="flex justify-between px-1">
              {CLAYS.map((c) => {
                const on = clay === c && !photo;
                return (
                  <button
                    key={c}
                    type="button"
                    aria-label={COLOR[c]}
                    title={COLOR[c]}
                    aria-pressed={on}
                    onClick={() => {
                      setPhoto(false);
                      setClay(c);
                    }}
                    className={`grid size-8 cursor-pointer place-items-center transition-transform hover:-translate-y-0.5 ${on ? "-translate-y-1" : ""}`}
                    style={{
                      background: CLAY[c],
                      boxShadow:
                        "inset 0 3px 0 0 rgb(255 255 255 / 0.4), inset 0 -3px 0 0 rgb(0 0 0 / 0.2), 0 -3px 0 0 var(--frame), 0 3px 0 0 var(--frame), -3px 0 0 0 var(--frame), 3px 0 0 0 var(--frame)",
                    }}
                  >
                    {on && <i className="size-2.5 bg-white" style={{ boxShadow: "0 0 0 3px var(--frame)" }} />}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-4 px-1">
              <PixelButton art="dado" tone="gold" onClick={shuffle} className="flex-1">
                Sortear
              </PixelButton>
              {me.avatarUrl && !photo && (
                <PixelButton onClick={() => setPhoto(true)} className="flex-1 px-2">
                  Usar foto
                </PixelButton>
              )}
            </div>
          </div>

          <div className="grid content-start gap-6">
            <div role="group" aria-label="O que mudar" className="flex flex-wrap gap-4 px-1">
              {SLOTS.map((s) => (
                <PixelButton
                  key={s.slot}
                  size="sm"
                  art={ICON[s.slot]}
                  tone={slot === s.slot ? "wine" : "cream"}
                  aria-pressed={slot === s.slot}
                  onClick={() => setSlot(s.slot)}
                  className="px-3"
                >
                  {s.label}
                </PixelButton>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-4 px-1 sm:grid-cols-4">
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
                    className={`skin skin-press grid cursor-pointer content-between justify-items-center gap-1 px-1 pt-2 pb-3.5 ${on ? "skin-gold" : "skin-option"}`}
                  >
                    <Character outfit={look} clay={clay} className="w-full max-w-[96px] [image-rendering:pixelated]" />
                    <span className="pix text-center text-[18px] leading-[0.95]">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-4 px-5 pt-3 pb-6 sm:px-7">
          {save.isError && (
            <p role="alert" className="mr-auto text-[14px] font-semibold text-[var(--panel-wrong)]">
              {save.error instanceof ApiError ? save.error.message : "não deu pra salvar agora. tenta de novo?"}
            </p>
          )}
          <PixelButton type="submit" tone="wine" art="certo" disabled={save.isPending} className="min-w-[150px]">
            {save.isPending ? "Salvando..." : "Salvar"}
          </PixelButton>
        </footer>
      </form>
    </PixelDialog>
  );
}
