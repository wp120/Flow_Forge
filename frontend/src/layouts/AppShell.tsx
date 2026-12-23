import { useEffect, useState } from "react";
import { Bell, ChevronRight, LogOut, Menu, Moon, Settings, Sun, X } from "lucide-react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Logo } from "./AuthLayout";
import type { Icon } from "../types/workflow";
import {
  LayoutDashboard,
  FileText,
  ClipboardList,
  ShieldCheck,
  GitBranch,
  Users,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { apiFetch } from "../lib/api";

const navItems: {
  label: string;
  to: string;
  icon: Icon;
  roles?: ("ADMIN" | "USER")[];
}[] = [
  { label: "Overview", to: "/", icon: LayoutDashboard },
  { label: "Forms", to: "/forms", icon: FileText },
  { label: "Requests", to: "/requests", icon: ClipboardList },
  { label: "Approvals", to: "/approvals", icon: ShieldCheck },
  { label: "Workflows", to: "/workflows", icon: GitBranch, roles: ["ADMIN"] },
  { label: "Users", to: "/users", icon: Users, roles: ["ADMIN"] },
];

export function AppShell() {
  const { currentUser, logout, demoLogin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [switchingDemoRole, setSwitchingDemoRole] = useState(false);
  const [demoSwitchError, setDemoSwitchError] = useState("");
  const [hasActionableApprovals, setHasActionableApprovals] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const role = currentUser?.role ?? "USER";

  useEffect(() => {
    if (role !== "USER") {
      setHasActionableApprovals(false);
      return;
    }

    apiFetch<{ pagination?: { total: number } }>(
      "/api/approvals?page=1&pageSize=1",
    )
      .then((data) =>
        setHasActionableApprovals((data.pagination?.total ?? 0) > 0),
      )
      .catch(() => setHasActionableApprovals(false));
  }, [role]);

  useEffect(() => {
    function refreshUnreadCount() {
      apiFetch<{ unreadCount: number }>("/api/notifications?page=1&pageSize=1")
        .then((data) => setUnreadNotifications(data.unreadCount))
        .catch(() => setUnreadNotifications(0));
    }

    refreshUnreadCount();
    window.addEventListener(
      "flowforge:notifications-updated",
      refreshUnreadCount,
    );
    return () =>
      window.removeEventListener(
        "flowforge:notifications-updated",
        refreshUnreadCount,
      );
  }, [location.pathname]);

  const items = navItems
    .filter((item) => !item.roles || item.roles.includes(role))
    .filter(
      (item) =>
        role === "ADMIN" ||
        (item.label !== "Overview" &&
          item.label !== "Approvals" &&
          item.label !== "Workflows" &&
          item.label !== "Users") ||
        (item.label === "Approvals" && hasActionableApprovals),
    )
    .map((item) =>
      role === "USER" && item.label === "Requests"
        ? { ...item, label: "My Submissions" }
        : item,
    );

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  async function handleDemoRoleSwitch(nextRole: "ADMIN" | "USER") {
    if (!currentUser?.isDemo || nextRole === role) return;
    setSwitchingDemoRole(true);
    setDemoSwitchError("");
    try {
      await demoLogin(nextRole);
      navigate("/");
    } catch (error) {
      setDemoSwitchError(error instanceof Error ? error.message : "Unable to switch demo role.");
    } finally {
      setSwitchingDemoRole(false);
    }
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="sidebar-top">
          <Logo />
          <button
            className="icon-button mobile-only"
            onClick={() => setOpen(false)}
          >
            <X size={18} />
          </button>
        </div>
        <div className="workspace-switch">
          <span className="workspace-avatar">N</span>
          <div>
            <strong>
              {currentUser?.companyId ? "Company workspace" : "FlowForge"}
            </strong>
            <small>{currentUser?.email ?? "Authenticated user"}</small>
          </div>
          <ChevronRight size={15} />
        </div>
        <nav>
          {items.map(({ label, to, icon: ItemIcon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `nav-item ${isActive ? "active" : ""}`
              }
              onClick={() => setOpen(false)}
            >
              <ItemIcon size={17} />
              <span>{label}</span>
              {label === "Approvals" && hasActionableApprovals && (
                <span className="nav-count">!</span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <NavLink to="/notifications" className="nav-item">
            <Bell size={17} />
            <span>Notifications</span>
            {unreadNotifications > 0 && (
              <span className="nav-count">{unreadNotifications}</span>
            )}
          </NavLink>
          <NavLink to="/settings" className="nav-item">
            <Settings size={17} />
            <span>Settings</span>
          </NavLink>
        </div>
      </aside>
      <div className="shell-content">
        <header className="topbar">
          <button
            className="icon-button mobile-only"
            onClick={() => setOpen(true)}
          >
            <Menu size={19} />
          </button>
          <div className="breadcrumbs">
            {location.pathname === "/"
              ? "Overview"
              : location.pathname
                  .split("/")
                  .filter(Boolean)
                  .map((part) => part[0].toUpperCase() + part.slice(1))
                  .join(" / ")}
          </div>
          <div className="topbar-actions">
            <button
              type="button"
              className="icon-button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={theme === "dark"}
              title={theme === "dark" ? "Light mode" : "Dark mode"}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <Link
              className="icon-button"
              aria-label="Notifications"
              to="/notifications"
            >
              <Bell size={18} />
              {unreadNotifications > 0 && <span className="notification-dot" />}
            </Link>
            <div className="profile">
              <span className="avatar">
                {currentUser?.name.slice(0, 2).toUpperCase() ?? "US"}
              </span>
              <div>
                <strong>{currentUser?.name ?? "User"}</strong>
                <small>
                  {role === "ADMIN" ? "Administrator" : "Team member"}
                </small>
              </div>
            </div>
            {currentUser?.isDemo && (
              <label className="demo-role-switch">
                <span>Switch role</span>
                <select
                  aria-label="Switch demo role"
                  value={role}
                  disabled={switchingDemoRole}
                  onChange={(event) => handleDemoRoleSwitch(event.target.value as "ADMIN" | "USER")}
                >
                  <option value="USER">User</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </label>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="logout"
              aria-label="Log out"
              title="Log out"
            >
              <LogOut size={16} />
              <span>Log out</span>
            </button>
          </div>
        </header>
        {demoSwitchError && <div className="error-banner demo-role-error">{demoSwitchError}</div>}
        <main className="main-content">
          <Outlet />
        </main>
        <footer>
          FlowForge <span>·</span> {currentUser?.name ?? "Workspace"}{" "}
          <span>·</span> <Link to="/settings">Workspace settings</Link>
        </footer>
      </div>
    </div>
  );
}
