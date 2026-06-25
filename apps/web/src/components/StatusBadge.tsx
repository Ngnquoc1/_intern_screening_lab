import type { ExecutionRecord, TestSummary } from "@intern-lab/shared";

export function StatusBadge({ status }: { status: TestSummary["status"] | ExecutionRecord["status"] }) {
  return <span className={`status status-${status}`}>{status}</span>;
}
