import type { LinkPreview, Project, Stage } from "@connect/shared";
import { ghost, iso, parse, usersById } from "./rows";

interface ProjectRow {
  id: string;
  slug: string;
  owner_id: string;
  name: string;
  tagline: string;
  url: string;
  repo: string | null;
  stage: string;
  tags: string;
  preview: string | null;
  created_at: number;
  stars: number;
  votes: number;
  presentations: number;
  comments: number;
  mine: number;
}

const SELECT = `
  SELECT p.*,
    (SELECT COUNT(*) FROM stars s WHERE s.project_id = p.id) AS stars,
    (SELECT COALESCE(SUM(points), 0) FROM pitches x WHERE x.project_id = p.id) AS votes,
    (SELECT COUNT(*) FROM pitches x WHERE x.project_id = p.id) AS presentations,
    (SELECT COUNT(*) FROM comments cm WHERE cm.project_id = p.id) AS comments,
    EXISTS (SELECT 1 FROM stars s WHERE s.project_id = p.id AND s.user_id = ?1) AS mine
  FROM projects p`;

export async function loadProjects(db: D1Database, meId: string, where = "", ...binds: unknown[]): Promise<Project[]> {
  const { results } = await db
    .prepare(`${SELECT} ${where} ORDER BY stars DESC, p.created_at DESC`)
    .bind(meId, ...binds)
    .all<ProjectRow>();
  const owners = await usersById(
    db,
    results.map((r) => r.owner_id),
  );
  return results.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    tagline: r.tagline,
    url: r.url,
    repo: r.repo,
    stage: r.stage as Stage,
    tags: parse<string[]>(r.tags, []),
    owner: owners.get(r.owner_id) ?? ghost(r.owner_id),
    preview: parse<LinkPreview | null>(r.preview, null),
    stars: r.stars,
    votes: r.votes,
    presentations: r.presentations,
    comments: r.comments,
    starredByMe: !!r.mine,
    createdAt: iso(r.created_at),
  }));
}

export async function mainProject(db: D1Database, userId: string) {
  const [first] = await loadProjects(db, userId, "WHERE p.owner_id = ?2", userId);
  return first ?? null;
}
