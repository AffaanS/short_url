import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import pg from "pg";
import type { FastifyInstance } from "fastify";
import { registerRoutes } from "./routes/index.js";

const DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgres://postgres:postgres@localhost:5432/postgres";
const PORT = Number(process.env.PORT) || 8000;

export async function buildApp(): Promise<FastifyInstance> {
  const pool = new pg.Pool({ connectionString: DATABASE_URL });
  const app: FastifyInstance = Fastify({ logger: true });

  await app.register(cors, { origin: true });

  app.decorate("db", pool);

  app.addHook("onClose", async () => {
    await pool.end();
  });

  await registerRoutes(app);
  return app;
}

// Start server when run directly (not imported by tests)
const isDirectRun =
  process.argv[1]?.endsWith("server.ts") ||
  process.argv[1]?.endsWith("server.js");

if (isDirectRun) {
  const app = await buildApp();
  try {
    await app.listen({ port: PORT, host: "0.0.0.0" });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}
