import { BARE, type User } from "@connect/shared";
import { useMutation } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { useLogoutConfirm } from "../../app/LogoutConfirm";
import { Art } from "../../components/Art";
import { Avatar } from "../../components/Avatar";
import { notify } from "../../components/Island";
import { useDismiss } from "../../lib/useDismiss";
import { PixelButton } from "../../components/PixelButton";
import { first } from "../../lib/format";
import { useLogout, useMe } from "../../lib/queries";
import { Podium } from "./Podium";
import { Profile } from "./Profile";
import { saveMe } from "./save";

export function Account() {
  const me = useMe();
  const leave = useLogoutConfirm(useLogout());
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const box = useDismiss(open, () => setOpen(false));

  if (!me) return null;
  const photo = me.outfit ? null : me.avatarUrl;
  return (
    <div ref={box} className="relative">
      <PixelButton aria-expanded={open} aria-label={`Sua conta, ${me.name}`} onClick={() => setOpen(!open)} className="max-sm:px-2">
        <Avatar user={me} size="sm" />
        <span className="max-w-[120px] truncate max-sm:hidden">{first(me.name)}</span>
      </PixelButton>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97, transition: { duration: 0.12 } }}
            transition={{ type: "spring", stiffness: 480, damping: 30 }}
            style={{ transformOrigin: "top right" }}
            className="skin skin-plate absolute top-[calc(100%+16px)] right-0 z-30 grid w-[304px] grid-cols-[minmax(0,1fr)] gap-4 p-4 pb-5"
          >
            <button
              type="button"
              aria-label="Trocar o visual"
              onClick={() => {
                setOpen(false);
                setEditing(true);
              }}
              className="group cursor-pointer"
            >
              <Podium
                outfit={me.outfit ?? BARE}
                clay={me.clay}
                photo={photo}
                className="h-[172px] transition-[filter] group-hover:brightness-110"
              />
            </button>
            <div className="grid min-w-0 gap-1.5">
              <NameLine key={me.name} me={me} />
              <span className="truncate text-[13px] font-medium opacity-70">{me.email}</span>
            </div>
            <div className="grid gap-3.5">
              <PixelButton
                tone="wine"
                art="tunica"
                onClick={() => {
                  setOpen(false);
                  setEditing(true);
                }}
              >
                Editar perfil
              </PixelButton>
              <PixelButton
                size="sm"
                art="porta"
                onClick={() => {
                  setOpen(false);
                  leave.ask();
                }}
              >
                Sair
              </PixelButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {editing && <Profile me={me} onClose={() => setEditing(false)} />}
      {leave.sheet}
    </div>
  );
}

function NameLine({ me }: { me: User }) {
  const [on, setOn] = useState(false);
  const [name, setName] = useState(me.name);
  const save = useMutation({
    mutationFn: () => saveMe({ name: name.trim(), clay: me.clay, outfit: me.outfit ?? null }),
    onSuccess: () => {
      notify("nome salvo", "ok");
      setOn(false);
    },
    onError: (e) => notify(e.message, "warn"),
  });
  const ready = name.trim().length >= 2 && name.trim() !== me.name;

  if (!on)
    return (
      <button
        type="button"
        onClick={() => setOn(true)}
        title="Mudar o nome"
        className="group flex min-w-0 cursor-pointer items-center gap-2 text-left"
      >
        <b className="pix truncate text-[32px] leading-none">{me.name}</b>
        <Art name="lapis" className="transition-transform group-hover:-rotate-12" />
      </button>
    );
  return (
    <form
      className="flex min-w-0 items-center gap-4"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        if (ready) save.mutate();
        else setOn(false);
      }}
    >
      <input
        autoFocus
        aria-label="Seu nome"
        maxLength={40}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          e.nativeEvent.stopImmediatePropagation();
          setName(me.name);
          setOn(false);
        }}
        className="skin skin-field h-10 min-w-0 flex-1 bg-transparent px-3 text-[16px] font-semibold outline-none"
      />
      <PixelButton
        type="submit"
        tone="gold"
        art="certo"
        aria-label="Salvar o nome"
        disabled={save.isPending || name.trim().length < 2}
        className="h-10 px-1.5 [&>canvas]:ml-0"
      />
    </form>
  );
}
