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

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    },
    ...init
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return await response.json();
}

export const api = {
  login(email: string, password: string) {
    return request<{ user: SessionUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
  },
  logout() {
    return request<void>("/api/auth/logout", { method: "POST" });
  },
  me() {
    return request<{ user: SessionUser }>("/api/auth/me");
  },
  dashboard() {
    return request<DashboardStats>("/api/dashboard");
  },
  listTests(query: string) {
    const url = query ? `/api/tests?q=${encodeURIComponent(query)}` : "/api/tests";
    return request<TestSummary[]>(url);
  },
  getTest(id: string, includeHistory = true) {
    return request<TestDetail>(`/api/tests/${id}?includeHistory=${includeHistory ? "1" : "0"}`);
  },
  createTest(input: CreateTestInput) {
    return request<TestDetail>("/api/tests", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },
  updateTest(id: string, input: UpdateTestInput) {
    return request<TestDetail>(`/api/tests/${id}`, {
      method: "PATCH",
      body: JSON.stringify(input)
    });
  },
  runExecution(id: string, input: StartExecutionInput) {
    return request<ExecutionRecord>(`/api/tests/${id}/executions`, {
      method: "POST",
      body: JSON.stringify(input)
    });
  },
  listExecutions(id: string) {
    return request<ExecutionRecord[]>(`/api/tests/${id}/executions`);
  }
};
