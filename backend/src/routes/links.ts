import type { FastifyInstance, FastifyPluginAsync } from "fastify";
import { createLinkPreValidation, type CreateLinkBody } from "../validation.js";
import { nanoid } from "nanoid";

const linksPlugin: FastifyPluginAsync = async (app: FastifyInstance) => {
  // ── List all links ──────────────────────────────────────────────────
  app.get("/api/v1/links", async (_request, reply) => {
    const { rows } = await app.db.query(
      "SELECT id, slug, url, created_at FROM links ORDER BY created_at DESC"
    );
    const links = rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      targetUrl: r.url,
      createdAt: r.created_at,
    }));
    return reply.send(links);
  });

  // ── Create a short link ─────────────────────────────────────────────
  app.post(
    "/api/v1/links",
    { preValidation: createLinkPreValidation },
    async (request, reply) => {
      const body = request.body as CreateLinkBody;
      const slug = body.slug ?? nanoid(8);

      try {
        const { rows } = await app.db.query(
          "INSERT INTO links (slug, url) VALUES ($1, $2) RETURNING id, slug, url",
          [slug, body.targetUrl]
        );
        const row = rows[0];
        return reply.code(201).send({
          id: row.id,
          slug: row.slug,
          targetUrl: row.url,
        });
      } catch (err: unknown) {
        const pgErr = err as { code?: string };
        if (pgErr.code === "23505") {
          return reply.code(409).send({
            error: "Conflict",
            message: "A link with this slug already exists",
          });
        }
        app.log.error(err);
        return reply.code(500).send({
          error: "Internal Server Error",
          message: "Failed to create link",
        });
      }
    }
  );

  // ── Delete a link ───────────────────────────────────────────────────
  app.delete("/api/v1/links/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const { rowCount } = await app.db.query(
      "DELETE FROM links WHERE id = $1",
      [id]
    );
    if (rowCount === 0) {
      return reply.code(404).send({
        error: "Not Found",
        message: "Link not found",
      });
    }
    return reply.code(204).send();
  });

  // ── Redirect by slug (and record click) ─────────────────────────────
  app.get("/:slug", async (request, reply) => {
    const { slug } = request.params as { slug: string };

    // Skip API-like paths so analytics routes work
    if (slug === "api" || slug === "favicon.ico") {
      return reply.code(404).send({ error: "Not Found", message: "Link not found" });
    }

    const { rows } = await app.db.query(
      "SELECT id, url FROM links WHERE slug = $1",
      [slug]
    );
    if (rows.length === 0) {
      return reply.code(404).send({
        error: "Not Found",
        message: "Link not found",
      });
    }

    const link = rows[0];
    const userAgent = request.headers["user-agent"] ?? null;
    // Fire-and-forget click insert (don't block redirect)
    app.db
      .query(
        "INSERT INTO clicks (link_id, user_agent) VALUES ($1, $2)",
        [link.id, userAgent]
      )
      .catch((err) => app.log.error(err));

    return reply.code(302).redirect(link.url);
  });
};

export default linksPlugin;
