import { readOutfit, toPublic, type Access, type Clay, type Pose, type PublicUser, type Role, type User } from "@connect/shared";

export interface UserRow {
  id: string;
  github_id: number | null;
  github: string | null;
  email: string | null;
  handle: string;
  name: string;
  avatar_url: string | null;
  clay: string;
  pose: string;
  outfit: string | null;
  role: string;
  bio: string;
  onboarded: number;
  joined_at: number;
}

export const iso = (ms: number) => new Date(ms).toISOString();

export function parse<T>(v: string | null | undefined, fallback: T): T {
  if (!v) return fallback;
  try {
    return JSON.parse(v) as T;
  } catch {
    return fallback;
  }
}

export const toUser = (r: UserRow, access: Access = "visitor"): User => ({
  id: r.id,
  handle: r.handle,
  name: r.name,
  avatarUrl: r.avatar_url,
  clay: r.clay as Clay,
  pose: r.pose as Pose,
  outfit: readOutfit(parse(r.outfit, null)),
  role: r.role as Role,
  bio: r.bio,
  github: r.github,
  email: r.email,
  access,
  onboarded: !!r.onboarded,
  joinedAt: iso(r.joined_at),
});

export const marks = (n: number) => Array.from({ length: n }, () => "?").join(", ");

export async function usersById(db: D1Database, ids: Iterable<string>) {
  const unique = [...new Set(ids)];
  const out = new Map<string, PublicUser>();
  for (let i = 0; i < unique.length; i += 90) {
    const chunk = unique.slice(i, i + 90);
    const { results } = await db
      .prepare(`SELECT * FROM users WHERE id IN (${marks(chunk.length)})`)
      .bind(...chunk)
      .all<UserRow>();
    for (const r of results) out.set(r.id, toPublic(toUser(r)));
  }
  return out;
}

export const ghost = (id: string): PublicUser => ({
  id,
  handle: "sumiu",
  name: "alguém que saiu",
  avatarUrl: null,
  clay: "sage",
  pose: "thinking",
  role: "member",
  bio: "",
  github: null,
});
