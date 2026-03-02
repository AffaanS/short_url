import "dotenv/config";
import request from "supertest";
import { describe, it, expect, beforeAll, afterAll } from "@jest/globals";
import { buildApp } from "../server.js";
import type { FastifyInstance } from "fastify";

describe("Links routes", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    // Clean up test data
    await app.db.query(
      "DELETE FROM clicks WHERE link_id IN (SELECT id FROM links WHERE slug IN ('redir1', 'daily1'))"
    );
    await app.db.query(
      "DELETE FROM links WHERE slug IN ('redir1', 'daily1')"
    );
    // Also clean any auto-generated slugs from the POST test
    await app.db.query(
      "DELETE FROM clicks WHERE link_id IN (SELECT id FROM links WHERE url = 'https://example.com/post-test')"
    );
    await app.db.query(
      "DELETE FROM links WHERE url = 'https://example.com/post-test'"
    );
    await app.close();
  });

  it("POST /api/v1/links creates a new link and returns 201 with slug", async () => {
    const res = await request(app.server)
      .post("/api/v1/links")
      .send({ targetUrl: "https://example.com/post-test" })
      .expect(201);

    expect(res.body).toMatchObject({
      slug: expect.any(String),
      targetUrl: "https://example.com/post-test",
    });
    expect(res.body.id).toBeDefined();
    expect(res.body.slug.length).toBeGreaterThan(0);
  });

  it("GET /nonexistent returns 404", async () => {
    await request(app.server)
      .get("/nonexistent")
      .expect(404)
      .expect((res) => {
        expect(res.body.error).toBe("Not Found");
        expect(res.body.message).toContain("Link not found");
      });
  });

  it("GET /:slug redirects (302) and creates a click row", async () => {
    const create = await request(app.server)
      .post("/api/v1/links")
      .send({
        targetUrl: "https://example.com/redirect-target",
        slug: "redir1",
      })
      .expect(201);
    const linkId = create.body.id;

    const redirectRes = await request(app.server)
      .get("/redir1")
      .redirects(0)
      .expect(302);

    expect(redirectRes.headers.location).toBe(
      "https://example.com/redirect-target"
    );

    // Wait briefly for fire-and-forget click insert
    await new Promise((r) => setTimeout(r, 200));

    const statsRes = await request(app.server)
      .get(`/api/v1/links/${linkId}/stats`)
      .expect(200);
    expect(statsRes.body.totalClicks).toBe(1);
  });

  it("GET /api/v1/links/:id/stats/daily returns correct aggregation", async () => {
    const create = await request(app.server)
      .post("/api/v1/links")
      .send({
        targetUrl: "https://example.com/daily-target",
        slug: "daily1",
      })
      .expect(201);
    const linkId = create.body.id;

    await request(app.server).get("/daily1").redirects(0).expect(302);
    await request(app.server).get("/daily1").redirects(0).expect(302);

    // Wait briefly for fire-and-forget click inserts
    await new Promise((r) => setTimeout(r, 300));

    const res = await request(app.server)
      .get(`/api/v1/links/${linkId}/stats/daily`)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
    const today = res.body.find(
      (d: { date: string; clicks: number }) => d.clicks >= 2
    );
    expect(today).toBeDefined();
    expect(today.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(today.clicks).toBe(2);
  });
});
