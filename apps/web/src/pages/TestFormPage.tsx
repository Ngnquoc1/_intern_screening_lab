import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { TestStatus } from "@intern-lab/shared";
import { api } from "../lib/api";

export function TestFormPage({ mode }: { mode: "create" | "edit" }) {
  const params = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = mode === "edit";
  const { data } = useQuery({
    queryKey: ["test", params.testId],
    queryFn: () => api.getTest(params.testId!),
    enabled: isEdit
  });

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TestStatus>("draft");
  const [configText, setConfigText] = useState("{\n  \"promptTone\": \"coach\"\n}");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!data) {
      return;
    }
    setTitle(data.title);
    setDescription(data.description);
    setStatus(data.status);
    setConfigText(JSON.stringify(data.config, null, 2));
  }, [data]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title,
        description,
        status,
        config: JSON.parse(configText)
      };

      if (isEdit) {
        return await api.updateTest(params.testId!, payload);
      }

      return await api.createTest(payload);
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["tests"] });
      queryClient.invalidateQueries({ queryKey: ["test", result.id] });
      navigate(`/tests/${result.id}`);
    },
    onError: (issue: Error) => {
      setError(issue.message);
    }
  });

  return (
    <div className="stack-lg">
      <section className="panel">
        <p className="eyebrow">{isEdit ? "Edit flow" : "Create flow"}</p>
        <h1>{isEdit ? "Edit test" : "Create test"}</h1>
        <p className="muted">Update test metadata and generation settings.</p>
      </section>

      <form
        className="panel stack"
        onSubmit={(event) => {
          event.preventDefault();
          setError(null);
          mutation.mutate();
        }}
      >
        <label>
          Title
          <input value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label>
          Description
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={4} />
        </label>
        <label>
          Status
          <select value={status} onChange={(event) => setStatus(event.target.value as TestStatus)}>
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="failed">Failed</option>
            <option value="completed">Completed</option>
          </select>
        </label>
        <label>
          Config JSON
          <textarea value={configText} onChange={(event) => setConfigText(event.target.value)} rows={8} />
        </label>
        <div className="button-row">
          <button className="primary-button" disabled={mutation.isPending} type="submit">
            {mutation.isPending ? "Saving..." : isEdit ? "Save changes" : "Create test"}
          </button>
          <Link className="ghost-button link-button" to={isEdit ? `/tests/${params.testId}` : "/tests"}>
            Cancel
          </Link>
        </div>
        {error && <p className="error-text">{error}</p>}
      </form>
    </div>
  );
}
