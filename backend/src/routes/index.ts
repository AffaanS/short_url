import type { FastifyInstance } from "fastify";
import linksPlugin from "./links.js";
import analyticsPlugin from "./analytics.js";

export async function registerRoutes(app: FastifyInstance): Promise<void> {
  await app.register(linksPlugin);
  await app.register(analyticsPlugin);
}
