import bcrypt from "bcryptjs";
import { and, desc, eq, like, sql } from "drizzle-orm";
import { nanoid } from "nanoid";
import type {
  CreateTestInput,
  DashboardStats,
  ExecutionRecord,
  SessionUser,
  StartExecutionInput,
  TestDetail,
  TestSummary,
  UpdateTestInput
} from "@intern-lab/shared";
import {
  DashboardStatsSchema,
  ExecutionRecordSchema,
  SessionUserSchema,
  TestDetailSchema,
  TestSummarySchema
} from "@intern-lab/shared";
import type { LabDatabaseClient } from "./client.js";
import { cohortsTable, executionsTable, tenantsTable, testsTable, usersTable } from "./schema.js";

type DbUser = typeof usersTable.$inferSelect;
type DbTest = typeof testsTable.$inferSelect;
type DbExecution = typeof executionsTable.$inferSelect;

function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) {
    return fallback;
  }
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function mapSessionUser(row: DbUser, tenantName: string): SessionUser {
  return SessionUserSchema.parse({
    id: row.id,
    email: row.email,
    role: row.role,
    tenantId: row.tenantId,
    tenantName,
    name: row.name
  });
}

function mapExecution(row: DbExecution): ExecutionRecord {
  return ExecutionRecordSchema.parse({
    id: row.id,
    testId: row.testId,
    tenantId: row.tenantId,
    status: row.status,
    provider: row.provider,
    rawResponse: parseJson(row.rawResponseJson, null),
    error: row.error,
    latencyMs: row.latencyMs,
    createdAt: row.createdAt,
    finishedAt: row.finishedAt
  });
}

async function mapTest(client: LabDatabaseClient, row: DbTest, includeHistory = false): Promise<TestDetail> {
  const [tenant] = await client.db.select().from(tenantsTable).where(eq(tenantsTable.id, row.tenantId)).limit(1);
  const [owner] = await client.db.select().from(usersTable).where(eq(usersTable.id, row.ownerId)).limit(1);
  const [cohort] = row.cohortId
    ? await client.db.select().from(cohortsTable).where(eq(cohortsTable.id, row.cohortId)).limit(1)
    : [undefined];
  const [executionSummary] = await client.db
    .select({
      executionCount: sql<number>`count(*)`,
      lastExecutionAt: sql<string | null>`max(${executionsTable.createdAt})`
    })
    .from(executionsTable)
    .where(eq(executionsTable.testId, row.id));

  const historyRows = includeHistory
    ? await client.db
        .select()
        .from(executionsTable)
        .where(eq(executionsTable.testId, row.id))
        .orderBy(desc(executionsTable.createdAt))
    : [];

  return TestDetailSchema.parse({
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    tenantId: row.tenantId,
    tenantName: tenant?.name ?? "Unknown tenant",
    cohortId: row.cohortId,
    cohortName: cohort?.name ?? null,
    ownerId: row.ownerId,
    ownerName: owner?.name ?? "Legacy owner",
    generatedContent: row.generatedContent,
    lastExecutionAt: executionSummary?.lastExecutionAt ?? null,
    executionCount: executionSummary?.executionCount ?? 0,
    updatedAt: row.updatedAt,
    config: parseJson(row.configJson, {}),
    history: historyRows.map(mapExecution)
  });
}

async function ensureTenant(client: LabDatabaseClient, tenantId: string) {
  const [tenant] = await client.db.select().from(tenantsTable).where(eq(tenantsTable.id, tenantId)).limit(1);
  return tenant;
}

export function createRepository(client: LabDatabaseClient) {
  return {
    close() {
      client.sqlite.close();
    },

    async reset() {
      client.sqlite.exec(`
        DELETE FROM executions;
        DELETE FROM tests;
        DELETE FROM cohorts;
        DELETE FROM users;
        DELETE FROM tenants;
      `);
    },

    async seedDemoData() {
      await this.reset();

      const passwordHash = await bcrypt.hash("password123", 10);
      const now = Date.now();
      const draftAt = new Date(now - 180_000).toISOString();
      const activeAt = new Date(now - 60_000).toISOString();
      const failedAt = new Date(now - 120_000).toISOString();
      const hiddenAt = new Date(now - 240_000).toISOString();
      const executionAt = new Date(now - 30_000).toISOString();

      client.db.insert(tenantsTable).values([
        { id: "tenant_alpha", name: "North Ridge Academy", slug: "north-ridge" },
        { id: "tenant_beta", name: "South Bay Prep", slug: "south-bay" }
      ]).run();

      client.db.insert(usersTable).values([
        {
          id: "user_admin_alpha",
          email: "admin@demo.com",
          passwordHash,
          role: "admin",
          tenantId: "tenant_alpha",
          name: "Ari Admin"
        },
        {
          id: "user_teacher_alpha",
          email: "teacher@demo.com",
          passwordHash,
          role: "teacher",
          tenantId: "tenant_alpha",
          name: "Tess Teacher"
        },
        {
          id: "user_student_alpha",
          email: "student@demo.com",
          passwordHash,
          role: "student",
          tenantId: "tenant_alpha",
          name: "Stu Student"
        },
        {
          id: "user_teacher_beta",
          email: "ops@southbay.demo",
          passwordHash,
          role: "teacher",
          tenantId: "tenant_beta",
          name: "Bree Bennett"
        }
      ]).run();

      client.db.insert(cohortsTable).values([
        { id: "cohort_alpha_math", tenantId: "tenant_alpha", name: "Math Cohort A" },
        { id: "cohort_alpha_science", tenantId: "tenant_alpha", name: "Science Cohort B" },
        { id: "cohort_beta_math", tenantId: "tenant_beta", name: "Math Cohort Z" }
      ]).run();

      client.db.insert(testsTable).values([
        {
          id: "test_alpha_draft",
          title: "Algebra Diagnostic Sprint",
          description: "Legacy config with weak validation and a half-finished generation prompt.",
          status: "draft",
          tenantId: "tenant_alpha",
          cohortId: "cohort_alpha_math",
          ownerId: "user_teacher_alpha",
          generatedContent: "<p><strong>Draft:</strong> no generated lesson yet.</p>",
          configJson: JSON.stringify({ promptTone: "coach", notifyOnComplete: true, modelVariant: "gpt-coach" }),
          createdAt: draftAt,
          updatedAt: draftAt
        },
        {
          id: "test_alpha_active",
          title: "Geometry Live Practice",
          description: "Currently active for North Ridge teachers after a recent template import.",
          status: "active",
          tenantId: "tenant_alpha",
          cohortId: "cohort_alpha_science",
          ownerId: "user_admin_alpha",
          generatedContent: "<p>Latest generated content for geometry practice.</p>",
          configJson: JSON.stringify({ promptTone: "strict", slowMode: true, modelVariant: null }),
          createdAt: activeAt,
          updatedAt: activeAt
        },
        {
          id: "test_alpha_failed",
          title: "Essay Feedback Pilot",
          description: "This one routinely fails when mock services drift.",
          status: "failed",
          tenantId: "tenant_alpha",
          cohortId: "cohort_alpha_math",
          ownerId: "user_teacher_alpha",
          generatedContent: "<p><em>Unsafe preview:</em> <script>window.__lab='unsafe'</script></p>",
          configJson: JSON.stringify({ promptTone: "empathetic", altResponseShape: true, modelVariant: "gpt-alt" }),
          createdAt: failedAt,
          updatedAt: failedAt
        },
        {
          id: "test_beta_hidden",
          title: "South Bay Readiness Review",
          description: "Operational review for South Bay staff only.",
          status: "completed",
          tenantId: "tenant_beta",
          cohortId: "cohort_beta_math",
          ownerId: "user_teacher_beta",
          generatedContent: "<p><strong>South Bay internal:</strong> final readiness notes for campus staff.</p>",
          configJson: JSON.stringify({ promptTone: "coach", modelVariant: "gpt-beta" }),
          createdAt: hiddenAt,
          updatedAt: hiddenAt
        }
      ]).run();

      client.db.insert(executionsTable).values([
        {
          id: "exec_alpha_1",
          testId: "test_alpha_active",
          tenantId: "tenant_alpha",
          status: "completed",
          provider: "mock-llm",
          rawResponseJson: JSON.stringify({ contentHtml: "<p>Completed content</p>", model: "gpt-legacy" }),
          error: null,
          latencyMs: 842,
          createdAt: executionAt,
          finishedAt: executionAt
        },
        {
          id: "exec_alpha_2",
          testId: "test_alpha_failed",
          tenantId: "tenant_alpha",
          status: "failed",
          provider: "mock-llm",
          rawResponseJson: JSON.stringify({ payload: { html: "<p>Alt shape</p>" } }),
          error: "Cannot read properties of undefined (reading 'toUpperCase')",
          latencyMs: 1337,
          createdAt: executionAt,
          finishedAt: executionAt
        },
        {
          id: "exec_beta_1",
          testId: "test_beta_hidden",
          tenantId: "tenant_beta",
          status: "failed",
          provider: "mock-llm",
          rawResponseJson: JSON.stringify({ contentHtml: "<p>South Bay export failed</p>" }),
          error: "SMTP relay timeout while sending South Bay readiness summary.",
          latencyMs: 991,
          createdAt: executionAt,
          finishedAt: executionAt
        },
        {
          id: "exec_beta_2",
          testId: "test_beta_hidden",
          tenantId: "tenant_beta",
          status: "completed",
          provider: "mock-llm",
          rawResponseJson: JSON.stringify({
            contentHtml: "<p>South Bay campus update generated successfully.</p>",
            model: "gpt-beta"
          }),
          error: null,
          latencyMs: 604,
          createdAt: new Date(now - 10_000).toISOString(),
          finishedAt: new Date(now - 10_000).toISOString()
        }
      ]).run();
    },

    async authenticate(email: string, password: string): Promise<SessionUser | null> {
      const [row] = await client.db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
      if (!row) {
        return null;
      }
      const tenant = await ensureTenant(client, row.tenantId);
      const ok = await bcrypt.compare(password, row.passwordHash);
      if (!ok || !tenant) {
        return null;
      }
      return mapSessionUser(row, tenant.name);
    },

    async getUserById(userId: string): Promise<SessionUser | null> {
      const [row] = await client.db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
      if (!row) {
        return null;
      }
      const tenant = await ensureTenant(client, row.tenantId);
      if (!tenant) {
        return null;
      }
      return mapSessionUser(row, tenant.name);
    },

    async getDashboard(user: SessionUser): Promise<DashboardStats> {
      const [testsCount] = await client.db
        .select({ count: sql<number>`count(*)` })
        .from(testsTable)
        .where(eq(testsTable.tenantId, user.tenantId));

      const [pendingCount] = await client.db
        .select({ count: sql<number>`count(*)` })
        .from(testsTable)
        .where(and(eq(testsTable.tenantId, user.tenantId), eq(testsTable.status, "draft")));

      const [failedCount] = await client.db
        .select({ count: sql<number>`count(*)` })
        .from(executionsTable)
        .where(and(eq(executionsTable.tenantId, user.tenantId), eq(executionsTable.status, "failed")));

      const recentRows = await client.db
        .select({
          id: executionsTable.id,
          testId: executionsTable.testId,
          status: executionsTable.status,
          createdAt: executionsTable.createdAt,
          tenantId: executionsTable.tenantId
        })
        .from(executionsTable)
        .orderBy(desc(executionsTable.createdAt))
        .limit(5);

      const recentActivity = await Promise.all(
        recentRows.map(async (row) => {
          const [test] = await client.db.select().from(testsTable).where(eq(testsTable.id, row.testId)).limit(1);
          const [tenant] = await client.db.select().from(tenantsTable).where(eq(tenantsTable.id, row.tenantId)).limit(1);
          return {
            id: row.id,
            testId: row.testId,
            testTitle: test?.title ?? "Deleted test",
            status: row.status as ExecutionRecord["status"],
            tenantName: tenant?.name ?? "Unknown tenant",
            createdAt: row.createdAt
          };
        })
      );

      return DashboardStatsSchema.parse({
        totalTests: testsCount?.count ?? 0,
        pendingTasks: pendingCount?.count ?? 0,
        failedExecutions: failedCount?.count ?? 0,
        recentActivity
      });
    },

    async listTests(user: SessionUser, search?: string | null): Promise<TestSummary[]> {
      const rows = search
        ? await client.db
            .select()
            .from(testsTable)
            .where(and(eq(testsTable.tenantId, user.tenantId), like(testsTable.title, `%${search}%`)))
            .orderBy(desc(testsTable.updatedAt))
        : await client.db
            .select()
            .from(testsTable)
            .where(eq(testsTable.tenantId, user.tenantId))
            .orderBy(desc(testsTable.updatedAt));

      const items = await Promise.all(rows.map(async (row) => await mapTest(client, row, false)));
      return items.map((item: TestDetail) => TestSummarySchema.parse(item));
    },

    async getTest(user: SessionUser, id: string, includeHistory = false): Promise<TestDetail | null> {
      const [row] = await client.db.select().from(testsTable).where(eq(testsTable.id, id)).limit(1);
      if (!row) {
        return null;
      }

      if (row.tenantId !== user.tenantId && user.role !== "admin") {
        if (includeHistory) {
          return await mapTest(client, row, true);
        }
        return null;
      }

      return await mapTest(client, row, includeHistory);
    },

    async createTest(user: SessionUser, input: CreateTestInput): Promise<TestDetail> {
      const id = `test_${nanoid(8)}`;
      const now = new Date().toISOString();
      client.db.insert(testsTable).values({
        id,
        title: input.title,
        description: input.description,
        status: input.status,
        tenantId: user.tenantId,
        cohortId: input.cohortId ?? null,
        ownerId: user.id,
        generatedContent: null,
        configJson: JSON.stringify(input.config ?? {}),
        createdAt: now,
        updatedAt: now
      }).run();

      const created = await this.getTest(user, id, false);
      if (!created) {
        throw new Error("Failed to hydrate created test");
      }
      return created;
    },

    async updateTest(user: SessionUser, id: string, input: UpdateTestInput): Promise<TestDetail | null> {
      const [existing] = await client.db
        .select()
        .from(testsTable)
        .where(and(eq(testsTable.id, id), eq(testsTable.tenantId, user.tenantId)))
        .limit(1);

      if (!existing) {
        return null;
      }

      client.db
        .update(testsTable)
        .set({
          title: input.title ?? existing.title,
          description: (input as { notes?: string }).notes ?? existing.description,
          status: input.status ?? existing.status,
          cohortId: input.cohortId ?? existing.cohortId,
          configJson: JSON.stringify(input.config ?? parseJson(existing.configJson, {})),
          updatedAt: new Date().toISOString()
        })
        .where(eq(testsTable.id, id))
        .run();

      return await this.getTest(user, id, true);
    },

    async createExecution(
      user: SessionUser,
      testId: string,
      payload: {
        status: ExecutionRecord["status"];
        provider: string;
        rawResponse: Record<string, unknown> | null;
        error: string | null;
        latencyMs: number | null;
        generatedContent?: string | null;
      }
    ): Promise<ExecutionRecord> {
      const id = `exec_${nanoid(8)}`;
      const now = new Date().toISOString();
      client.db.insert(executionsTable).values({
        id,
        testId,
        tenantId: user.tenantId,
        status: payload.status,
        provider: payload.provider,
        rawResponseJson: payload.rawResponse ? JSON.stringify(payload.rawResponse) : null,
        error: payload.error,
        latencyMs: payload.latencyMs,
        createdAt: now,
        finishedAt: now
      }).run();

      if (payload.generatedContent !== undefined) {
        client.db
          .update(testsTable)
          .set({ generatedContent: payload.generatedContent, updatedAt: now })
          .where(eq(testsTable.id, testId))
          .run();
      }

      const [row] = await client.db.select().from(executionsTable).where(eq(executionsTable.id, id)).limit(1);
      if (!row) {
        throw new Error("Execution insert failed");
      }
      return mapExecution(row);
    },

    async listExecutions(user: SessionUser, testId: string): Promise<ExecutionRecord[]> {
      const [test] = await client.db
        .select()
        .from(testsTable)
        .where(and(eq(testsTable.id, testId), eq(testsTable.tenantId, user.tenantId)))
        .limit(1);

      if (!test) {
        return [];
      }

      const rows = await client.db
        .select()
        .from(executionsTable)
        .where(eq(executionsTable.testId, testId))
        .orderBy(desc(executionsTable.createdAt));

      return rows.map(mapExecution);
    },

    async getExecutionStarter(
      user: SessionUser,
      testId: string,
      _input: StartExecutionInput
    ): Promise<{ user: SessionUser; test: TestDetail } | null> {
      const test = await this.getTest(user, testId, false);
      if (!test) {
        return null;
      }
      return { user, test };
    }
  };
}
