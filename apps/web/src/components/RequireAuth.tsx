import type { PropsWithChildren } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useCurrentUser } from "./Layout";

export function RequireAuth({ children }: PropsWithChildren) {
  const { data, isLoading, isError } = useCurrentUser();
  const location = useLocation();

  if (isLoading) {
    return <div className="centered-card">Loading session...</div>;
  }

  if (isError || !data?.user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}
