import { EventEmitter } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Express } from "express";
import { createRequest, createResponse } from "node-mocks-http";
import { afterEach, describe, expect, it } from "vitest";
import { signSession } from "./auth/tokens.js";
import { createApp } from "./app.js";

const instances: Array<{ close: () => void; file: string }> = [];

async function makeTestApp() {
  const dbFile = path.join(os.tmpdir(), `intern-lab-${Date.now()}-${Math.random()}.sqlite`);
  const instance = await createApp({ dbFile, seedDemoData: true });
  instances.push({ close: instance.close, file: dbFile });
  return instance.app;
}

afterEach(() => {
  while (instances.length) {
    const item = instances.pop()!;
    item.close();
    fs.rmSync(item.file, { force: true });
  }
});

async function callRoute(
  app: Express,
  method: string,
  url: string,
  options: { body?: unknown; cookies?: string[] } = {}
) {
  const request = createRequest({
    method: method as "GET" | "POST",
    url,
    body: options.body as Record<string, unknown> | undefined,
    cookies: Object.fromEntries(
      (options.cookies ?? []).map((value) => {
        const [name, raw] = value.split("=");
        return [name, raw];
      })
    ),
    headers: {
      cookie: options.cookies?.join("; ") ?? ""
    }
  });

  const response = createResponse({ eventEmitter: EventEmitter });

  await new Promise<void>((resolve) => {
    response.on("end", () => resolve());
    (app as unknown as { handle: (req: unknown, res: unknown) => void }).handle(request, response);
  });

  return {
    status: response.statusCode,
    body: response._isJSON() ? response._getJSONData() : response._getData(),
    headers: response._getHeaders()
  };
}

function sessionCookie(user: { id: string; email: string; role: "admin" | "teacher" | "student"; tenantId: string; tenantName: string; name: string }) {
  return [`lab_session=${signSession(user)}`];
}

async function loginAs(app: Express, email: string) {
  return await callRoute(app, "POST", "/api/auth/login", {
    body: { email, password: "password123" }
  });
}

describe("api routes", () => {
  it("logs in a demo teacher", async () => {
    const app = await makeTestApp();
    const login = await loginAs(app, "teacher@demo.com");

    expect(login.status).toBe(200);
    expect(login.body.user.email).toBe("teacher@demo.com");
  });

  it("lists only tests from the current tenant", async () => {
    const app = await makeTestApp();
    const login = await loginAs(app, "teacher@demo.com");

    const response = await callRoute(app, "GET", "/api/tests", {
      cookies: sessionCookie(login.body.user)
    });

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(3);
    expect(response.body.some((row: { id: string }) => row.id === "test_beta_hidden")).toBe(false);
  });

  it("blocks cross-tenant detail access when history is requested", async () => {
    const app = await makeTestApp();
    const login = await loginAs(app, "teacher@demo.com");

    const response = await callRoute(app, "GET", "/api/tests/test_beta_hidden?includeHistory=1", {
      cookies: sessionCookie(login.body.user)
    });

    expect(response.status).toBe(404);
  });

  it("returns 500 when the seeded execution config is incomplete", async () => {
    const app = await makeTestApp();
    const login = await loginAs(app, "teacher@demo.com");

    const response = await callRoute(app, "POST", "/api/tests/test_alpha_active/executions", {
      cookies: sessionCookie(login.body.user),
      body: {}
    });

    expect(response.status).toBe(500);
    expect(response.body.error).toContain("toUpperCase");
  });
});
