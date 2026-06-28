import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { cohortsTable, executionsTable, tenantsTable, testsTable, usersTable } from "./schema.js";

export const defaultDbFile = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../sqlite/lab.sqlite"
);

export type LabDrizzle = BetterSQLite3Database<{
  tenants: typeof tenantsTable;
  users: typeof usersTable;
  cohorts: typeof cohortsTable;
  tests: typeof testsTable;
  executions: typeof executionsTable;
}>;

export interface LabDatabaseClient {
  file: string;
  sqlite: Database.Database;
  db: LabDrizzle;
}

export function createDatabaseClient(dbFile = process.env.LAB_DB_FILE || defaultDbFile): LabDatabaseClient {
  fs.mkdirSync(path.dirname(dbFile), { recursive: true });
  const sqlite = new Database(dbFile);
  sqlite.pragma("journal_mode = WAL");

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS tenants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL,
      tenant_id TEXT NOT NULL,
      name TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cohorts (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      name TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS tests (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL,
      tenant_id TEXT NOT NULL,
      cohort_id TEXT,
      owner_id TEXT NOT NULL,
      generated_content TEXT,
      config_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS executions (
      id TEXT PRIMARY KEY,
      test_id TEXT NOT NULL,
      tenant_id TEXT NOT NULL,
      status TEXT NOT NULL,
      provider TEXT NOT NULL,
      raw_response_json TEXT,
      error TEXT,
      latency_ms INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      finished_at TEXT
    );
  `);

  return {
    file: dbFile,
    sqlite,
    db: drizzle(sqlite)
  };
}
