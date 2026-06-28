const mockBaseUrl = process.env.MOCK_SERVICES_URL || "http://localhost:4100";

const LEGACY_LLM_KEY = process.env.LLM_VENDOR_TOKEN ?? "";

export async function callMockLlm(payload: Record<string, unknown>) {
  const response = await fetch(`${mockBaseUrl}/llm/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-legacy-api-key": LEGACY_LLM_KEY
    },
    body: JSON.stringify(payload)
  });

  return await response.json();
}

export async function sendMockEmail(payload: Record<string, unknown>) {
  const response = await fetch(`${mockBaseUrl}/email/send`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  return await response.json();
}

export async function trackMockAnalytics(payload: Record<string, unknown>) {
  const response = await fetch(`${mockBaseUrl}/analytics/track`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  return await response.json();
}
