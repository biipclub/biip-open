import type { PublicUser } from "@connect/shared";
import { AvatarFrame } from "./AvatarFrame";
import { CLAY, pose } from "./clay";

const SIZES = { xs: 22, sm: 30, md: 38, lg: 52, xl: 88, xxl: 120 } as const;
type Size = keyof typeof SIZES;

interface Props {
  user: Pick<PublicUser, "name" | "avatarUrl" | "clay" | "pose"> & Partial<Pick<PublicUser, "handle" | "role">>;
  size?: Size;
  className?: string;
}

export function Avatar({ user, size = "md", className = "" }: Props) {
  const px = SIZES[size];
  const host = user.role === "host" && px >= 52;
  const face = (
    <span
      className={`relative inline-grid shrink-0 overflow-hidden rounded-full align-top ${host ? "" : className}`}
      style={{ width: px, height: px, background: user.avatarUrl ? undefined : `color-mix(in srgb, ${CLAY[user.clay]} 30%, var(--card))` }}
    >
      {user.avatarUrl ? (
        <img src={user.avatarUrl} alt={user.name} draggable={false} className="size-full object-cover" />
      ) : (
        <img
          src={pose(user.pose)}
          alt={user.name}
          draggable={false}
          className="absolute inset-x-0 bottom-[3%] mx-auto h-[80%] w-auto object-contain"
        />
      )}
    </span>
  );
  if (!host) return face;
  return (
    <span className={`relative inline-grid shrink-0 rounded-full align-top ${className}`} style={{ width: px, height: px }}>
      {face}
      <AvatarFrame px={px} handle={user.handle ?? "host"} />
    </span>
  );
}

export function AvatarStack({
  people,
  max = 4,
  size = "sm",
  ring = "ring-card",
}: {
  people: Pick<PublicUser, "id" | "name" | "avatarUrl" | "clay" | "pose">[];
  max?: number;
  size?: Size;
  ring?: string;
}) {
  const unique = [...new Map(people.map((p) => [p.id, p])).values()];
  const shown = unique.slice(0, max);
  const rest = unique.length - shown.length;
  const px = SIZES[size];
  return (
    <span className="flex items-center">
      {shown.map((p, i) => (
        <Avatar key={p.id} user={p} size={size} className={`ring-2 ${ring} ${i ? "-ml-2" : ""}`} />
      ))}
      {rest > 0 && (
        <span
          className={`-ml-2 grid shrink-0 place-items-center rounded-full bg-fill font-semibold text-mute tabular ring-2 ${ring}`}
          style={{ width: px, height: px, fontSize: Math.max(9, Math.round(px * 0.36)) }}
        >
          +{rest}
        </span>
      )}
    </span>
  );
}
