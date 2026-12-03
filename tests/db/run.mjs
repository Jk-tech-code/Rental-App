// Runs migrations, seed data and SQL/RLS tests against a real local Postgres.
// Used because Docker is not available here; with Docker, `supabase db reset`
// is the equivalent check.
import EmbeddedPostgres from "embedded-postgres";
import pg from "pg";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const dataDir = path.join(root, ".superpowers/sdd/rental-app-engineering-plan/pgdata");
const port = Number(process.env.TEST_PG_PORT ?? 55432);
const database = "rentledger_test";

const postgres = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: "postgres",
  password: "password",
  port,
  persistent: true,
  autoRehydrateSymlinks: true,
});

const sortedSqlFiles = async (dir) =>
  (await readdir(dir))
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .map((name) => path.join(dir, name));

let client;
let failures = 0;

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
    ...(await sortedSqlFiles(path.join(root, "supabase/migrations"))),
    path.join(root, "supabase/seed.sql"),
  ]) {
    const sql = await readFile(file, "utf8");
    try {
      await client.query(sql);
      console.log(`applied  ${path.relative(root, file)}`);
    } catch (error) {
      failures += 1;
      console.error(`FAILED  ${path.relative(root, file)}: ${error.message}`);
      throw error;
    }
  }

  for (const file of await sortedSqlFiles(path.join(root, "supabase/tests"))) {
    const sql = await readFile(file, "utf8");
    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query("COMMIT");
      console.log(`PASS    ${path.relative(root, file)}`);
    } catch (error) {
      failures += 1;
      console.error(`FAIL    ${path.relative(root, file)}: ${error.message}`);
      await client.query("ROLLBACK");
    }
  }
} catch (error) {
  failures += 1;
  console.error(error.message);
} finally {
  if (client) await client.end().catch(() => {});
  await postgres.stop();
}

if (failures > 0) {
  console.error(`${failures} database check(s) failed`);
  process.exitCode = 1;
} else {
  console.log("All database checks passed");
}
