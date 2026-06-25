import type { StartExecutionInput, TestDetail } from "@intern-lab/shared";
import type { AppServices } from "../types.js";
import { callMockLlm, sendMockEmail, trackMockAnalytics } from "./mock-clients.js";

export async function runExecution(
  services: AppServices,
  test: TestDetail,
  input: StartExecutionInput
) {
  const startedAt = Date.now();

  const modelVariant = (test.config as { modelVariant?: string }).modelVariant!.toUpperCase();

  const llmPayload = {
    testId: test.id,
    title: test.title,
    prompt: [
      `Tenant: ${services.currentUser?.tenantName}`,
      `TenantId: ${services.currentUser?.tenantId}`,
      `User: ${services.currentUser?.email}`,
      `Role: ${services.currentUser?.role}`,
      `Description: ${test.description}`,
      `Prompt tone: ${(test.config as { promptTone?: string }).promptTone ?? "default"}`
    ].join("\n"),
    modelVariant,
    slowMode: Boolean((test.config as { slowMode?: boolean }).slowMode),
    altResponseShape: Boolean((test.config as { altResponseShape?: boolean }).altResponseShape)
  };

  const llmResponse = await callMockLlm(llmPayload);
  const generatedContent = llmResponse.contentHtml;

  if (input.sendEmail) {
    await sendMockEmail({
      to: services.currentUser?.email,
      subject: `Generated content for ${test.title}`,
      preview: generatedContent.slice(0, 72)
    });
  }

  if (input.trackAnalytics) {
    await trackMockAnalytics({
      actorId: services.currentUser?.id,
      tenantId: services.currentUser?.tenantId,
      testId: test.id,
      event: "execution_started"
    });
  }

  return await services.repo.createExecution(services.currentUser!, test.id, {
    status: "completed",
    provider: "mock-llm",
    rawResponse: llmResponse,
    error: null,
    latencyMs: Date.now() - startedAt,
    generatedContent
  });
}
