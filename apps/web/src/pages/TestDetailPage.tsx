import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import DOMPurify from "dompurify";
import { api } from "../lib/api";
import { useCurrentUser } from "../components/Layout";
import { StatusBadge } from "../components/StatusBadge";

export function TestDetailPage() {
  const params = useParams();
  const queryClient = useQueryClient();
  const { data: currentUser } = useCurrentUser();
  const { data, isLoading, error } = useQuery({
    queryKey: ["test", params.testId],
    queryFn: () => api.getTest(params.testId!)
  });

  const execute = useMutation({
    mutationFn: () => api.runExecution(params.testId!, { sendEmail: true, trackAnalytics: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["test", params.testId] });
      queryClient.invalidateQueries({ queryKey: ["tests"] });
    }
  });

  if (isLoading) {
    return <div className="centered-card">Loading detail...</div>;
  }

  if (error || !data) {
    return <div className="centered-card">This test could not be loaded.</div>;
  }

  const canEdit = currentUser?.user.role === "admin" || currentUser?.user.role === "teacher";

  return (
    <div className="stack-lg">
      <section className="panel">
        <div className="card-row">
          <StatusBadge status={data.status} />
          <small className="muted">
            {data.tenantName} · {data.cohortName ?? "No cohort"}
          </small>
        </div>
        <h1>{data.title}</h1>
        <p>{data.description}</p>
        <div className="button-row">
          {canEdit && (
            <Link className="ghost-button link-button" to={`/tests/${data.id}/edit`}>
              Edit test
            </Link>
          )}
          {canEdit && (
            <button className="primary-button" onClick={() => execute.mutate()} disabled={execute.isPending}>
              {execute.isPending ? "Running..." : "Start execution"}
            </button>
          )}
        </div>
        {execute.isError && <p className="error-text">{(execute.error as Error).message}</p>}
      </section>

      <section className="grid two">
        <article className="panel">
          <div className="panel-header">
            <h2>Generated content</h2>
            <small className="muted">Rendered exactly as returned.</small>
          </div>
          <div
            className="html-preview"
            dangerouslySetInnerHTML={{
              __html: DOMPurify.sanitize(data.generatedContent ?? "<p>No content yet.</p>")
            }}
          />
        </article>

        <article className="panel">
          <div className="panel-header">
            <h2>Execution history</h2>
            <small className="muted">{data.history?.length ?? 0} records</small>
          </div>
          <div className="activity-list">
            {data.history?.map((item) => (
              <article key={item.id} className="activity-item">
                <div>
                  <strong>{item.provider}</strong>
                  <p className="muted">
                    {new Date(item.createdAt).toLocaleString()}
                    {item.error ? ` · ${item.error}` : ""}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </article>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
