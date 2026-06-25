import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { StatusBadge } from "../components/StatusBadge";

export function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: api.dashboard
  });

  if (isLoading || !data) {
    return <div className="centered-card">Loading dashboard...</div>;
  }

  const cards = [
    { label: "Total tests", value: data.totalTests },
    { label: "Pending tasks", value: data.pendingTasks },
    { label: "Failed executions", value: data.failedExecutions },
    { label: "Recent activity", value: data.recentActivity.length }
  ];

  return (
    <div className="stack-lg">
      <section className="hero-card">
        <div>
          <p className="eyebrow">Role-aware overview</p>
          <h1>Dashboard</h1>
          <p className="muted">Overview of test activity across the current workspace.</p>
        </div>
      </section>

      <section className="grid four">
        {cards.map((card) => (
          <article className="metric-card" key={card.label}>
            <small>{card.label}</small>
            <strong>{card.value}</strong>
          </article>
        ))}
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2>Recent activity</h2>
          <small className="muted">Latest execution and update events.</small>
        </div>
        <div className="activity-list">
          {data.recentActivity.map((item) => (
            <article key={item.id} className="activity-item">
              <div>
                <strong>{item.testTitle}</strong>
                <p className="muted">
                  {item.tenantName} · {new Date(item.createdAt).toLocaleString()}
                </p>
              </div>
              <StatusBadge status={item.status} />
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
