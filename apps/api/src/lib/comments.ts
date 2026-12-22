import type { Comment } from "@connect/shared";
import { ghost, iso, usersById } from "./rows";

interface CommentRow {
  id: string;
  project_id: string;
  author_id: string;
  parent_id: string | null;
  body: string;
  created_at: number;
  votes: number;
  mine: number;
}

const SELECT = `
  SELECT c.*,
    (SELECT COUNT(*) FROM comment_votes v WHERE v.comment_id = c.id) AS votes,
    EXISTS (SELECT 1 FROM comment_votes v WHERE v.comment_id = c.id AND v.user_id = ?1) AS mine
  FROM comments c`;

async function hydrate(db: D1Database, rows: CommentRow[]): Promise<Comment[]> {
  const authors = await usersById(
    db,
    rows.map((r) => r.author_id),
  );
  return rows.map((r) => ({
    id: r.id,
    projectId: r.project_id,
    parentId: r.parent_id,
    body: r.body,
    author: authors.get(r.author_id) ?? ghost(r.author_id),
    votes: r.votes,
    votedByMe: !!r.mine,
    createdAt: iso(r.created_at),
  }));
}

export async function oneComment(db: D1Database, meId: string, commentId: string): Promise<Comment | null> {
  const row = await db.prepare(`${SELECT} WHERE c.id = ?2`).bind(meId, commentId).first<CommentRow>();
  if (!row) return null;
  const [comment] = await hydrate(db, [row]);
  return comment;
}
