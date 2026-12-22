import { Trash } from "@phosphor-icons/react";
import { useState } from "react";
import { Button } from "./Button";

interface Props {
  children: React.ReactNode;
  onConfirm: () => void;
  busy?: boolean;
  size?: "sm" | "md";
  className?: string;
}

export function ConfirmButton({ children, onConfirm, busy, size = "sm", className }: Props) {
  const [sure, setSure] = useState(false);
  return (
    <Button
      size={size}
      tone={sure ? "danger" : "secondary"}
      icon={Trash}
      busy={busy}
      className={className}
      onBlur={() => setSure(false)}
      onClick={() => (sure ? onConfirm() : setSure(true))}
    >
      {sure ? "certeza?" : children}
    </Button>
  );
}
