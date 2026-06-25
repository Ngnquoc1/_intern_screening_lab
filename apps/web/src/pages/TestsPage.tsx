import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { StatusBadge } from "../components/StatusBadge";

export function TestsPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");

  const { data = [], isLoading } = useQuery({
    queryKey: ["tests", query],
    queryFn: () => api.listTests(query)
  });

  const filtered = data.filter((item) => {
    if (status === "all") {
      return true;
    }

    const expectedStatus = status === "failed" ? "failure" : status;
    return item.status === expectedStatus;
  });

  return (
    <div className="stack-lg">
      <section className="panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">Searchable list</p>
            <h1>Tests</h1>
          </div>
          <div className="filters">
            <input
              placeholder="Search by title"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="all">All statuses</option>
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="failed">Failed</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
      </section>

      {isLoading ? (
        <div className="centered-card">Loading tests...</div>
      ) : (
        <section className="grid two">
          {filtered.map((item) => (
            <article key={item.id} className="test-card">
              <div className="card-row">
                <StatusBadge status={item.status} />
                <small className="muted">{item.tenantName}</small>
              </div>
              <h2>{item.title}</h2>
              <p>{item.description}</p>
              <dl className="mini-grid">
                <div>
                  <dt>Cohort</dt>
                  <dd>{item.cohortName ?? "Unassigned"}</dd>
                </div>
                <div>
                  <dt>Owner</dt>
                  <dd>{item.ownerName}</dd>
                </div>
                <div>
                  <dt>Executions</dt>
                  <dd>{item.executionCount}</dd>
                </div>
                <div>
                  <dt>Updated</dt>
                  <dd>{new Date(item.updatedAt).toLocaleDateString()}</dd>
                </div>
              </dl>
              <Link className="primary-link" to={`/tests/${item.id}`}>
                Open detail
              </Link>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
