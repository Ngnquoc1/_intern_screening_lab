import { Link, NavLink, useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { PropsWithChildren } from "react";
import { api } from "../lib/api";

export function useCurrentUser() {
  return useQuery({
    queryKey: ["me"],
    queryFn: api.me,
    retry: false
  });
}

export function Layout({ children }: PropsWithChildren) {
  const navigate = useNavigate();
  const { data } = useCurrentUser();
  const logout = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      navigate("/login");
      window.location.reload();
    }
  });

  const role = data?.user.role;

  return (
    <div className="shell">
      <header className="topbar">
        <Link to="/dashboard" className="brand">
          <span className="brand-mark">IL</span>
          <div>
            <strong>Ops Workbench</strong>
            <small>Assessment operations</small>
          </div>
        </Link>
        <nav className="nav-links">
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/tests">Tests</NavLink>
          {(role === "admin" || role === "teacher") && <NavLink to="/tests/new">Create</NavLink>}
        </nav>
        <div className="user-chip">
          <div>
            <strong>{data?.user.name}</strong>
            <small>
              {data?.user.role} · {data?.user.tenantName}
            </small>
          </div>
          <button className="ghost-button" onClick={() => logout.mutate()}>
            Logout
          </button>
        </div>
      </header>
      <main className="page">{children}</main>
    </div>
  );
}
