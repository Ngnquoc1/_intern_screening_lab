import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const tenantsTable = sqliteTable("tenants", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull()
});

export const usersTable = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull(),
  tenantId: text("tenant_id").notNull(),
  name: text("name").notNull()
});

export const cohortsTable = sqliteTable("cohorts", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  name: text("name").notNull()
});

export const testsTable = sqliteTable("tests", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  status: text("status").notNull(),
  tenantId: text("tenant_id").notNull(),
  cohortId: text("cohort_id"),
  ownerId: text("owner_id").notNull(),
  generatedContent: text("generated_content"),
  configJson: text("config_json").notNull().default("{}"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`)
});

export const executionsTable = sqliteTable("executions", {
  id: text("id").primaryKey(),
  testId: text("test_id").notNull(),
  tenantId: text("tenant_id").notNull(),
  status: text("status").notNull(),
  provider: text("provider").notNull(),
  rawResponseJson: text("raw_response_json"),
  error: text("error"),
  latencyMs: integer("latency_ms"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  finishedAt: text("finished_at")
});
