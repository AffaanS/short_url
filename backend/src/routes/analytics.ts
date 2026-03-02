import type { FastifyInstance, FastifyPluginAsync } from "fastify";

const analyticsPlugin: FastifyPluginAsync = async (app: FastifyInstance) => {
  // ── Total clicks for a link ──────────────────────────────────────────
  app.get("/api/v1/links/:id/stats", async (request, reply) => {
    const { id } = request.params as { id: string };

    // Verify link exists
    const { rows: linkRows } = await app.db.query(
      "SELECT id FROM links WHERE id = $1",
      [id]
    );
    if (linkRows.length === 0) {
      return reply.code(404).send({
        error: "Not Found",
        message: "Link not found",
      });
    }

    const { rows } = await app.db.query(
      "SELECT COUNT(*)::INT AS total FROM clicks WHERE link_id = $1",
      [id]
    );
    return reply.send({ totalClicks: rows[0].total });
  });

  // ── Daily clicks for a link (last 30 days) ──────────────────────────
  app.get("/api/v1/links/:id/stats/daily", async (request, reply) => {
    const { id } = request.params as { id: string };

    // Verify link exists
    const { rows: linkRows } = await app.db.query(
      "SELECT id FROM links WHERE id = $1",
      [id]
    );
    if (linkRows.length === 0) {
      return reply.code(404).send({
        error: "Not Found",
        message: "Link not found",
      });
    }

    const { rows } = await app.db.query(
      `SELECT (clicked_at AT TIME ZONE 'UTC')::DATE AS day,
              COUNT(*)::INT AS clicks
       FROM clicks
       WHERE link_id = $1
         AND clicked_at >= (now() AT TIME ZONE 'UTC') - INTERVAL '30 days'
       GROUP BY (clicked_at AT TIME ZONE 'UTC')::DATE
       ORDER BY day`,
      [id]
    );

    const daily = rows.map((r) => ({
      date: (r.day as Date).toISOString().slice(0, 10),
      clicks: r.clicks,
    }));

    return reply.send(daily);
  });
};

export default analyticsPlugin;
