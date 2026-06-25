import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../lib/api";

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("teacher@demo.com");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState<string | null>(null);

  const login = useMutation({
    mutationFn: () => api.login(email, password),
    onSuccess: () => {
      const from = (location.state as { from?: string } | null)?.from || "/dashboard";
      navigate(from);
      window.location.reload();
    },
    onError: (issue: Error) => {
      setError(issue.message);
    }
  });

  return (
    <div className="login-shell">
      <section className="login-card">
        <p className="eyebrow">Assessment operations</p>
        <h1>Ops Workbench</h1>
        <p className="muted">
          Sign in with a local account to view tenant-scoped test operations.
        </p>

        <div className="demo-users">
          <button onClick={() => setEmail("admin@demo.com")}>admin@demo.com</button>
          <button onClick={() => setEmail("teacher@demo.com")}>teacher@demo.com</button>
          <button onClick={() => setEmail("student@demo.com")}>student@demo.com</button>
        </div>

        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault();
            setError(null);
            login.mutate();
          }}
        >
          <label>
            Email
            <input value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <button className="primary-button" type="submit" disabled={login.isPending}>
            {login.isPending ? "Signing in..." : "Sign in"}
          </button>
        </form>

        {error && <p className="error-text">{error}</p>}
      </section>
    </div>
  );
}
