import type { ReactNode } from "react";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
} from "react-router-dom";
import { Button } from "./components/ui";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import type { BackendStatus } from "./types/auth";
import { ThemeProvider } from "./contexts/ThemeContext";
import { AppShell } from "./layouts/AppShell";
import { Login, Register, ForgotPassword } from "./pages/AuthPages";
import { Dashboard } from "./pages/DashboardPage";
import { Forms, FormEditor, FormSubmissions, FillForm } from "./pages/FormsPages";
import { Workflows, WorkflowEditor } from "./pages/WorkflowPages";
import { Requests, RequestDetails, Approvals } from "./pages/RequestPages";
import {
  UsersPage,
  Notifications,
  SettingsPage,
} from "./pages/OrganizationPages";

function LoadingScreen({
  message = "Loading...",
  action,
}: {
  message?: string;
  action?: ReactNode;
}) {
  return (
    <div className="auth-loading" role="status" aria-live="polite">
      <div className="auth-loading-card">
        <div className="auth-loading-mark" aria-hidden="true">
          <span />
        </div>
        <p className="auth-loading-brand">FlowForge</p>
        <p className="auth-loading-message">{message}</p>
        {action && <div className="auth-loading-action">{action}</div>}
      </div>
    </div>
  );
}

function AuthLoadingScreen({
  backendStatus,
  retryBackend,
  message = "Waking up your workspace...",
}: {
  backendStatus: BackendStatus;
  retryBackend: () => void;
  message?: string;
}) {
  const unavailable = backendStatus === "unavailable";
  return (
    <LoadingScreen
      message={
        unavailable
          ? "The server is taking longer than usual to start."
          : message
      }
      action={
        unavailable ? (
          <Button onClick={retryBackend}>Try again</Button>
        ) : undefined
      }
    />
  );
}

function ProtectedRoute() {
  const { isAuthenticated, loading, backendStatus, retryBackend } = useAuth();

  if (loading || backendStatus === "unavailable") {
    return (
      <AuthLoadingScreen
        backendStatus={backendStatus}
        retryBackend={retryBackend}
      />
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

function PublicOnlyRoute() {
  const { isAuthenticated, loading, backendStatus, retryBackend } = useAuth();

  if (loading || backendStatus === "unavailable") {
    return (
      <AuthLoadingScreen
        backendStatus={backendStatus}
        retryBackend={retryBackend}
        message="Loading..."
      />
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

function HomeRoute() {
  const { currentUser } = useAuth();
  return currentUser?.role === "ADMIN" ? <Dashboard /> : <Navigate to="/forms" replace />;
}

function AdminOnlyRoute() {
  const { currentUser } = useAuth();
  return currentUser?.role === "ADMIN" ? <Outlet /> : <Navigate to="/forms" replace />;
}

function RegularUserRoute() {
  const { currentUser } = useAuth();
  return currentUser?.role === "USER" ? <Outlet /> : <Navigate to="/forms" replace />;
}

function FormRoute() {
  const { currentUser } = useAuth();
  return currentUser?.role === "ADMIN" ? <FormEditor /> : <FormSubmissions />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<HomeRoute />} />
          <Route path="/forms" element={<Forms />} />
          <Route element={<AdminOnlyRoute />}>
            <Route path="/forms/new" element={<FormEditor />} />
            <Route path="/workflows" element={<Workflows />} />
            <Route path="/workflows/new" element={<WorkflowEditor />} />
            <Route path="/workflows/:id" element={<WorkflowEditor />} />
            <Route path="/users" element={<UsersPage />} />
          </Route>
          <Route element={<RegularUserRoute />}>
            <Route path="/forms/:id/fill" element={<FillForm />} />
          </Route>
          <Route path="/forms/:id" element={<FormRoute />} />
          <Route path="/requests" element={<Requests />} />
          <Route path="/requests/:id" element={<RequestDetails />} />
          <Route path="/approvals" element={<Approvals />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
