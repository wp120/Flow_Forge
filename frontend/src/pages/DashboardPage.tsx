import {
  ClipboardList,
  ChevronRight,
  FileText,
  GitBranch,
  SlidersHorizontal,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RequestTable } from "../components/RequestTable";
import { PageHeader } from "../components/ui";
import { useAuth } from "../contexts/AuthContext";
import { apiFetch } from "../lib/api";
import type { RequestSummary } from "../types/workflow";

type StatValue = { count: number; changePercent?: number; newThisMonth?: number };
type OverviewStats = {
  totalRequests: StatValue;
  pendingApprovals: StatValue;
  approvedRequests: StatValue;
  rejectedRequests: StatValue;
};

function formatPercent(change: number) {
  return change > 0 ? `+${change}%` : `${change}%`;
}

const todayLabel = new Date()
  .toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  })
  .toUpperCase();

export function Dashboard() {
  const { currentUser } = useAuth();
  const [requests, setRequests] = useState<RequestSummary[]>([]);
  const [approvals, setApprovals] = useState<RequestSummary[]>([]);
  const [stats, setStats] = useState<OverviewStats | null>(null);

  useEffect(() => {
    async function loadStats() {
      try {
        const data = await apiFetch<{ stats: OverviewStats }>(
          "/api/overview/stats",
        );
        setStats(data.stats);
      } catch {
        setStats(null);
      }
    }

    async function loadRequests() {
      try {
        const data = await apiFetch<{ requests: RequestSummary[] }>(
          "/api/requests",
        );
        setRequests(data.requests.slice(0, 3));
      } catch {
        setRequests([]);
      }
    }

    async function loadApprovals() {
      try {
        const data = await apiFetch<{ approvals: RequestSummary[] }>("/api/approvals?page=1&pageSize=2");
        setApprovals(data.approvals);
      } catch {
        setApprovals([]);
      }
    }

    loadStats();
    loadRequests();
    loadApprovals();
  }, []);

  const metricCards = [
    {
      label: "Total requests",
      value: stats ? String(stats.totalRequests.count) : "—",
      delta: stats ? formatPercent(stats.totalRequests.changePercent ?? 0) : "—",
      note: "this month",
      positive: (stats?.totalRequests.changePercent ?? 0) > 0,
    },
    {
      label: "Pending approvals",
      value: stats ? String(stats.pendingApprovals.count) : "—",
      delta: stats ? `+${stats.pendingApprovals.newThisMonth ?? 0}` : "—",
      note: "new this month",
      positive: false,
    },
    {
      label: "Approved requests",
      value: stats ? String(stats.approvedRequests.count) : "—",
      delta: stats
        ? formatPercent(stats.approvedRequests.changePercent ?? 0)
        : "—",
      note: "this month",
      positive: (stats?.approvedRequests.changePercent ?? 0) > 0,
    },
    {
      label: "Rejected requests",
      value: stats ? String(stats.rejectedRequests.count) : "—",
      delta: stats
        ? formatPercent(stats.rejectedRequests.changePercent ?? 0)
        : "—",
      note: "this month",
      positive: false,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={todayLabel}
        title={`Good morning, ${currentUser?.name}`}
        description={`Here’s what is moving through ${currentUser?.companyName || "your organization"} today.`}
        action={
          <div className="header-actions">
            <Link to="/forms" className="button button-primary">
              <FileText size={16} /> See forms
            </Link>
            <Link to="/workflows" className="button button-secondary">
              <GitBranch size={16} /> See workflows
            </Link>
          </div>
        }
      />
      <div className="metric-grid">
        {metricCards.map(({ label, value, delta, note, positive }) => (
          <div className="metric" key={label}>
            <div className="metric-top">
              <span>{label}</span>
              <SlidersHorizontal size={16} />
            </div>
            <strong>{value}</strong>
            <small>
              <b className={positive ? "positive" : "neutral"}>{delta}</b>{" "}
              {note}
            </small>
          </div>
        ))}
      </div>
      <div className="content-grid">
        <section className="panel panel-wide">
          <div className="panel-heading">
            <div>
              <h2>Recent requests</h2>
              <p>Activity across your organization</p>
            </div>
            <Link to="/requests" className="text-link">
              View all <ChevronRight size={15} />
            </Link>
          </div>
          <RequestTable rows={requests} />
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Needs your attention</h2>
              <p>Requests waiting for review</p>
            </div>
          </div>
          <div className="attention-list">
            {approvals.map((request) => (
              <Link
                to={`/requests/${request.id}?approval=1`}
                className="attention-item"
                key={request.id}
              >
                <span className="attention-icon">
                  <ClipboardList size={16} />
                </span>
                <div>
                  <strong>{request.id}</strong>
                  <p>{request.form}</p>
                  <small>{request.step}</small>
                </div>
                <ChevronRight size={15} />
              </Link>
            ))}
            {approvals.length === 0 && <p className="attention-empty">No approvals currently require your attention.</p>}
          </div>
          <Link to="/approvals" className="button button-secondary full-width">
            Open approval queue
          </Link>
        </section>
      </div>
    </>
  );
}
