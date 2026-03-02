import "dotenv/config";
import pg from "pg";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const DATABASE_URL =
    process.env.DATABASE_URL ??
    "postgres://postgres:postgres@localhost:5432/postgres";

async function migrate(): Promise<void> {
    const pool = new pg.Pool({ connectionString: DATABASE_URL });
    const migrationsDir = join(__dirname, "migrations");

    const files = ["001_init.sql", "002_analytics_functions.sql"];
    for (const file of files) {
        const sql = readFileSync(join(migrationsDir, file), "utf-8");
        console.log(`Running migration: ${file}`);
        await pool.query(sql);
    }

    // Run seed
    const seedSql = readFileSync(join(__dirname, "seed.sql"), "utf-8");
    console.log("Running seed.sql");
    await pool.query(seedSql);

    await pool.end();
    console.log("Migrations and seed complete.");
}

migrate().catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
});
