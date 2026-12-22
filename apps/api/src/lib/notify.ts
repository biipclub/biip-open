import type { NoticeKind } from "@connect/shared";
import { id } from "./ids";

interface Notice {
  kind: NoticeKind;
  title: string;
  body?: string;
  href: string;
  fromId?: string | null;
}

export async function tell(db: D1Database, userIds: string[], n: Notice) {
  const to = [...new Set(userIds)].filter((u) => u !== n.fromId);
  if (!to.length) return;
  const at = Date.now();
  await db.batch(
    to.map((userId) =>
      db
        .prepare("INSERT INTO notices (id, user_id, kind, title, body, href, from_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(id("n"), userId, n.kind, n.title, n.body ?? "", n.href, n.fromId ?? null, at),
    ),
  );
}
