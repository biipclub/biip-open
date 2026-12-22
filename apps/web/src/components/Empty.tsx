import type { Pose } from "@connect/shared";
import { Biipo } from "./Biipo";

export function Empty({
  pose = "thinking",
  title,
  children,
  className = "",
}: {
  pose?: Pose;
  title: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`grid justify-items-center gap-3 px-6 py-14 text-center ${className}`}>
      <Biipo is={pose} className="h-20 w-auto" />
      <p className="text-[15px] font-semibold">{title}</p>
      {children && <div className="grid max-w-sm justify-items-center gap-4 text-[13.5px] text-mute">{children}</div>}
    </div>
  );
}
