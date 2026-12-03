// Generates src/types/database.ts from the local schema without Docker.
import EmbeddedPostgres from "embedded-postgres";
import pg from "pg";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const dataDir = path.join(root, ".superpowers/sdd/rental-app-engineering-plan/pgdata");
const port = Number(process.env.TEST_PG_PORT ?? 55433);
const database = "rentledger_types";

const postgres = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: "postgres",
  password: "password",
  port,
  persistent: true,
  autoRehydrateSymlinks: true,
});

const sqlFilesIn = async (dir) =>
  (await readdir(dir))
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .map((name) => path.join(dir, name));

let client;
try {
  if (!existsSync(path.join(dataDir, "PG_VERSION"))) await postgres.initialise();
  await postgres.start();

  const admin = postgres.getPgClient();
  await admin.connect();
  await admin.query(
    `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
     WHERE datname = '${database}' AND pid <> pg_backend_pid()`,
  );
  await admin.query(`DROP DATABASE IF EXISTS ${database}`);
  await admin.query(`CREATE DATABASE ${database}`);
  await admin.end();

  client = new pg.Client({
    host: "127.0.0.1",
    port,
    user: "postgres",
    password: "password",
    database,
  });
  await client.connect();

  for (const file of [
    path.join(root, "tests/db/bootstrap.sql"),
    ...(await sqlFilesIn(path.join(root, "supabase/migrations"))),
    path.join(root, "supabase/seed.sql"),
  ]) {
    await client.query(await readFile(file, "utf8"));
  }

  const url = `postgresql://postgres:password@127.0.0.1:${port}/${database}`;
  const types = execFileSync(
    "supabase",
    ["gen", "types", "typescript", "--schema", "public", `--remote=${url}`],
    { encoding: "utf8", cwd: root },
  );
  await writeFile(path.join(root, "src/types/database.ts"), types);
  console.log("Generated src/types/database.ts");
} finally {
  if (client) await client.end().catch(() => {});
  await postgres.stop();
}
