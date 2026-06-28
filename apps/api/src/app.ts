import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { createDatabaseClient, createRepository } from "@intern-lab/db";
import { CreateTestInputSchema, StartExecutionInputSchema, UpdateTestInputSchema } from "@intern-lab/shared";
import { signSession } from "./auth/tokens.js";
import { attachServices, requireAuth, requireRole } from "./middleware/auth.js";
import { runExecution } from "./services/execution-service.js";
import type { AppServices } from "./types.js";

interface CreateAppOptions {
  dbFile?: string;
  seedDemoData?: boolean;
}

export async function createApp(options: CreateAppOptions = {}) {
  const client = createDatabaseClient(options.dbFile);
  const repo = createRepository(client);

  if (options.seedDemoData) {
    await repo.seedDemoData();
  }

  const app = express();

  const allowedOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.use(attachServices({ repo }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "api" });
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await repo.authenticate(email, password);
    if (!user) {
      return res.status(401).json({ error: "Invalid demo credentials" });
    }

    res.cookie("lab_session", signSession(user), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 8 * 60 * 60 * 1000
    });

    return res.json({ user });
  });

  app.post("/api/auth/logout", (_req, res) => {
    res.clearCookie("lab_session");
    res.status(204).send();
  });

  app.get("/api/auth/me", requireAuth, async (req, res) => {
    res.json({ user: req.sessionUser });
  });

  app.get("/api/dashboard", requireAuth, async (req, res) => {
    const dashboard = await repo.getDashboard(req.sessionUser!);
    res.json(dashboard);
  });

  app.get("/api/tests", requireAuth, async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q : null;
    const tests = await repo.listTests(req.sessionUser!, q);
    res.json(tests);
  });

  app.get("/api/tests/:id", requireAuth, async (req, res) => {
    const testId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const includeHistory = req.query.includeHistory === "1";
    const test = await repo.getTest(req.sessionUser!, testId, includeHistory);
    if (!test) {
      return res.status(404).json({ error: "Test not found" });
    }
    res.json(test);
  });

  app.post("/api/tests", requireAuth, requireRole("admin", "teacher"), async (req, res) => {
    const parsed = CreateTestInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid test payload", issues: parsed.error.flatten() });
    }

    const created = await repo.createTest(req.sessionUser!, parsed.data);
    res.status(201).json(created);
  });

  app.patch("/api/tests/:id", requireAuth, requireRole("admin", "teacher"), async (req, res) => {
    const testId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const parsed = UpdateTestInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid update payload", issues: parsed.error.flatten() });
    }

    const updated = await repo.updateTest(req.sessionUser!, testId, parsed.data);
    if (!updated) {
      return res.status(404).json({ error: "Test not found" });
    }
    res.json(updated);
  });

  app.get("/api/tests/:id/executions", requireAuth, async (req, res) => {
    const testId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const rows = await repo.listExecutions(req.sessionUser!, testId);
    res.json(rows);
  });

  app.post("/api/tests/:id/executions", requireAuth, async (req, res) => {
    const testId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const input = StartExecutionInputSchema.parse(req.body ?? {});
    const starter = await repo.getExecutionStarter(req.sessionUser!, testId, input);
    if (!starter) {
      return res.status(404).json({ error: "Test not found" });
    }

    const services: AppServices = {
      repo,
      currentUser: req.sessionUser
    };

    try {
      const execution = await runExecution(services, starter.test, input);
      res.status(201).json(execution);
    } catch (error) {
      await repo.createExecution(req.sessionUser!, starter.test.id, {
        status: "failed",
        provider: "mock-llm",
        rawResponse: null,
        error: error instanceof Error ? error.message : "Unknown execution failure",
        latencyMs: null
      });

      console.error("Execution failed", error);
      res.status(500).json({
        error: error instanceof Error ? error.message : "Unknown execution failure"
      });
    }
  });

  return {
    app,
    repo,
    close: () => repo.close()
  };
}
