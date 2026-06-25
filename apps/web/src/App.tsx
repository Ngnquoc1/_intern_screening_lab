import { Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "./components/Layout";
import { RequireAuth } from "./components/RequireAuth";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { TestDetailPage } from "./pages/TestDetailPage";
import { TestFormPage } from "./pages/TestFormPage";
import { TestsPage } from "./pages/TestsPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="*"
        element={
          <RequireAuth>
            <Layout>
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/tests" element={<TestsPage />} />
                <Route path="/tests/new" element={<TestFormPage mode="create" />} />
                <Route path="/tests/:testId" element={<TestDetailPage />} />
                <Route path="/tests/:testId/edit" element={<TestFormPage mode="edit" />} />
              </Routes>
            </Layout>
          </RequireAuth>
        }
      />
    </Routes>
  );
}
