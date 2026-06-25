import { z } from "zod";

export const userRoleSchema = z.enum(["admin", "teacher", "student"]);
export const testStatusSchema = z.enum(["draft", "active", "failed", "completed"]);
export const executionStatusSchema = z.enum(["queued", "running", "failed", "completed"]);

export type UserRole = z.infer<typeof userRoleSchema>;
export type TestStatus = z.infer<typeof testStatusSchema>;
export type ExecutionStatus = z.infer<typeof executionStatusSchema>;

export const SessionUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  role: userRoleSchema,
  tenantId: z.string(),
  tenantName: z.string(),
  name: z.string()
});

export const TenantSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string()
});

export const CohortSchema = z.object({
  id: z.string(),
  name: z.string(),
  tenantId: z.string()
});

export const TestConfigSchema = z
  .object({
    promptTone: z.string().optional(),
    modelVariant: z.string().optional(),
    slowMode: z.boolean().optional(),
    altResponseShape: z.boolean().optional(),
    notifyOnComplete: z.boolean().optional()
  })
  .passthrough();

export const TestSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  status: testStatusSchema,
  tenantId: z.string(),
  tenantName: z.string(),
  cohortId: z.string().nullable(),
  cohortName: z.string().nullable(),
  ownerId: z.string(),
  ownerName: z.string(),
  generatedContent: z.string().nullable(),
  lastExecutionAt: z.string().nullable(),
  executionCount: z.number(),
  updatedAt: z.string()
});

export const ExecutionRecordSchema = z.object({
  id: z.string(),
  testId: z.string(),
  tenantId: z.string(),
  status: executionStatusSchema,
  provider: z.string(),
  rawResponse: z.record(z.any()).nullable(),
  error: z.string().nullable(),
  latencyMs: z.number().nullable(),
  createdAt: z.string(),
  finishedAt: z.string().nullable()
});

export const TestDetailSchema = TestSummarySchema.extend({
  config: z.record(z.any()),
  history: z.array(ExecutionRecordSchema).optional()
});

export const DashboardStatsSchema = z.object({
  totalTests: z.number(),
  pendingTasks: z.number(),
  failedExecutions: z.number(),
  recentActivity: z.array(
    z.object({
      id: z.string(),
      testId: z.string(),
      testTitle: z.string(),
      status: executionStatusSchema,
      tenantName: z.string(),
      createdAt: z.string()
    })
  )
});

export const CreateTestInputSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  status: testStatusSchema.default("draft"),
  cohortId: z.string().nullable().optional(),
  config: z.record(z.any()).default({})
});

export const UpdateTestInputSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  status: testStatusSchema.optional(),
  cohortId: z.string().nullable().optional(),
  config: z.record(z.any()).optional()
});

export const StartExecutionInputSchema = z.object({
  sendEmail: z.boolean().default(true),
  trackAnalytics: z.boolean().default(true)
});

export const MockLlmResponseSchema = z.object({
  contentHtml: z.string(),
  model: z.string(),
  tokens: z.number()
});

export type SessionUser = z.infer<typeof SessionUserSchema>;
export type Tenant = z.infer<typeof TenantSchema>;
export type Cohort = z.infer<typeof CohortSchema>;
export type TestSummary = z.infer<typeof TestSummarySchema>;
export type TestDetail = z.infer<typeof TestDetailSchema>;
export type ExecutionRecord = z.infer<typeof ExecutionRecordSchema>;
export type DashboardStats = z.infer<typeof DashboardStatsSchema>;
export type CreateTestInput = z.infer<typeof CreateTestInputSchema>;
export type UpdateTestInput = z.infer<typeof UpdateTestInputSchema>;
export type StartExecutionInput = z.infer<typeof StartExecutionInputSchema>;
export type MockLlmResponse = z.infer<typeof MockLlmResponseSchema>;

export const demoCredentials = [
  { email: "admin@demo.com", password: "password123", role: "admin" },
  { email: "teacher@demo.com", password: "password123", role: "teacher" },
  { email: "student@demo.com", password: "password123", role: "student" }
] as const;
