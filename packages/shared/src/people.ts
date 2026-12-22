import type { PublicUser, User } from "./types";

export const toPublic = (u: User): PublicUser => ({
  id: u.id,
  handle: u.handle,
  name: u.name,
  avatarUrl: u.avatarUrl,
  clay: u.clay,
  pose: u.pose,
  outfit: u.outfit,
  role: u.role,
  bio: u.bio,
  github: u.github,
});

export const firstName = (u: Pick<PublicUser, "name">) => u.name.split(" ")[0];

// Gravações: qualquer pessoa com conta assiste.
export const watches = (u: Pick<User, "id"> | null | undefined) => !!u;
