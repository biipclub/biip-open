import { Hono, type Context } from "hono";
import type { Ctx } from "../env";
import { ownerOnly } from "../auth/sessions";
import { id } from "../lib/ids";
import { nope } from "../lib/errors";
import { loadProjects } from "../lib/projects";
import { oneComment } from "../lib/comments";
import { maybe, pick, slugify, tags, text, url } from "../lib/validate";
import { tell } from "../lib/notify";
import { heal, unfurl, unfurlOrNull } from "../lib/unfurl";

const STAGES = ["ideia", "construindo", "beta", "no-ar", "receita"] as const;

async function one(db: D1Database, meId: string, slugOrId: string) {
  const [project] = await loadProjects(db, meId, "WHERE p.slug = ?2 OR p.id = ?2", slugOrId);
  if (!project) throw nope.gone("projeto não encontrado");
  return project;
}

async function owned(c: Context<Ctx>) {
  const me = c.get("me");
  const project = await one(c.env.DB, me.id, c.req.param("id")!);
  ownerOnly(me, project.owner.id);
  return project;
}

export const projects = new Hono<Ctx>()
  .get("/", async (c) => {
    const list = await loadProjects(c.env.DB, c.get("me").id);
    c.executionCtx.waitUntil(heal(c.env, list));
    return c.json(list);
  })

  .get("/:slug", async (c) => c.json(await one(c.env.DB, c.get("me").id, c.req.param("slug"))))

  .post("/", async (c) => {
    const me = c.get("me");
    const body = await c.req.json<Record<string, unknown>>();
    const name = text(body.name, 40, "nome");
    const slug = slugify(name);
    if (slug.length < 2) throw nope.bad("dá um nome pro projeto");
    if (await c.env.DB.prepare("SELECT 1 FROM projects WHERE slug = ?").bind(slug).first())
      throw nope.taken("já existe um projeto com esse nome");
    const link = url(body.url);
    await c.env.DB.prepare(
      "INSERT INTO projects (id, slug, owner_id, name, tagline, url, repo, stage, tags, preview, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
      .bind(
        id("p"),
        slug,
        me.id,
        name,
        maybe(body.tagline, 90) ?? "",
        link,
        maybe(body.repo, 200),
        pick(body.stage ?? "construindo", STAGES, "estágio"),
        JSON.stringify(tags(body.tags)),
        JSON.stringify(await unfurlOrNull(c.env, link)),
        Date.now(),
      )
      .run();
    return c.json(await one(c.env.DB, me.id, slug), 201);
  })

  .patch("/:id", async (c) => {
    const project = await owned(c);
    const body = await c.req.json<Record<string, unknown>>();
    const link = body.url === undefined ? project.url : url(body.url);
    const preview = link === project.url ? JSON.stringify(project.preview) : JSON.stringify(await unfurlOrNull(c.env, link));
    await c.env.DB.prepare("UPDATE projects SET name = ?, tagline = ?, url = ?, repo = ?, stage = ?, tags = ?, preview = ? WHERE id = ?")
      .bind(
        body.name === undefined ? project.name : text(body.name, 40, "nome"),
        body.tagline === undefined ? project.tagline : (maybe(body.tagline, 90) ?? ""),
        link,
        body.repo === undefined ? project.repo : maybe(body.repo, 200),
        body.stage === undefined ? project.stage : pick(body.stage, STAGES, "estágio"),
        JSON.stringify(body.tags === undefined ? project.tags : tags(body.tags)),
        preview,
        project.id,
      )
      .run();
    return c.json(await one(c.env.DB, c.get("me").id, project.id));
  })

  .post("/:id/refresh", async (c) => {
    const project = await owned(c);
    await unfurl(c.env, project.url, true).catch(() => null);
    return c.json(await one(c.env.DB, c.get("me").id, project.id));
  })

  .delete("/:id", async (c) => {
    const project = await owned(c);
    await c.env.DB.prepare("DELETE FROM projects WHERE id = ?").bind(project.id).run();
    return c.body(null, 204);
  })

  .post("/:id/star", async (c) => {
    const me = c.get("me");
    const project = await one(c.env.DB, me.id, c.req.param("id"));
    const { on } = await c.req.json<{ on: boolean }>();
    if (on) {
      const added = await c.env.DB.prepare("INSERT OR IGNORE INTO stars (user_id, project_id, at) VALUES (?, ?, ?)")
        .bind(me.id, project.id, Date.now())
        .run();
      if (added.meta.changes) {
        c.executionCtx.waitUntil(
          tell(c.env.DB, [project.owner.id], {
            kind: "starred",
            title: `${me.name.split(" ")[0]} deu estrela no ${project.name}`,
            href: `/projetos/${project.slug}`,
            fromId: me.id,
          }),
        );
      }
    } else {
      await c.env.DB.prepare("DELETE FROM stars WHERE user_id = ? AND project_id = ?").bind(me.id, project.id).run();
    }
    return c.json(await one(c.env.DB, me.id, project.id));
  })

  .post("/:id/comments", async (c) => {
    const me = c.get("me");
    const project = await one(c.env.DB, me.id, c.req.param("id"));
    const body = await c.req.json<{ body?: unknown; parentId?: unknown }>();
    const content = text(body.body, 2000, "comentário");
    if (!content) throw nope.bad("escreve alguma coisa");
    const parentId = typeof body.parentId === "string" ? body.parentId : null;
    if (parentId) {
      const parent = await c.env.DB.prepare("SELECT project_id FROM comments WHERE id = ?").bind(parentId).first<{ project_id: string }>();
      if (!parent || parent.project_id !== project.id) throw nope.bad("esse comentário sumiu");
    }
    const cid = id("c");
    await c.env.DB.prepare("INSERT INTO comments (id, project_id, author_id, parent_id, body, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(cid, project.id, me.id, parentId, content, Date.now())
      .run();
    return c.json(await oneComment(c.env.DB, me.id, cid), 201);
  })

  .post("/:id/comments/:cid/vote", async (c) => {
    const me = c.get("me");
    await one(c.env.DB, me.id, c.req.param("id"));
    const cid = c.req.param("cid");
    const { on } = await c.req.json<{ on: boolean }>();
    if (on) {
      await c.env.DB.prepare("INSERT OR IGNORE INTO comment_votes (user_id, comment_id, at) VALUES (?, ?, ?)")
        .bind(me.id, cid, Date.now())
        .run();
    } else {
      await c.env.DB.prepare("DELETE FROM comment_votes WHERE user_id = ? AND comment_id = ?").bind(me.id, cid).run();
    }
    const comment = await oneComment(c.env.DB, me.id, cid);
    if (!comment) throw nope.gone("esse comentário sumiu");
    return c.json(comment);
  })

  .delete("/:id/comments/:cid", async (c) => {
    const me = c.get("me");
    await one(c.env.DB, me.id, c.req.param("id"));
    const row = await c.env.DB.prepare("SELECT author_id FROM comments WHERE id = ?")
      .bind(c.req.param("cid"))
      .first<{ author_id: string }>();
    if (!row) throw nope.gone("esse comentário sumiu");
    if (row.author_id !== me.id && me.role !== "admin") throw nope.forbidden("isso não é seu");
    await c.env.DB.prepare("DELETE FROM comments WHERE id = ?").bind(c.req.param("cid")).run();
    return c.body(null, 204);
  });

export const preview = new Hono<Ctx>().get("/", async (c) => c.json(await unfurl(c.env, url(c.req.query("url")))));
