"use client";

import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

/* Syncpedia brand: orange · green · ink · blue · yellow */
const CHART_COLORS = ["#ff662a", "#2f9e7b", "#1e1e1e", "#3b6ea5", "#ffde7b", "#8a837c", "#5c4a3a"];

export type NamedCount = { label: string; value: number };
export type DailyCount = { date: string; count: number };
export type DailyRevenue = { date: string; count: number; amount: number };

export type AdminAnalytics = {
  rangeDays: number;
  kpis: {
    leadsTotal: number;
    leads7d: number;
    leadsWindow: number;
    appsTotal: number;
    apps7d: number;
    appsWindow: number;
    studentsTotal: number;
    studentsComplete: number;
    purchasesTotal: number;
    revenueInr: number;
    revenueWindow: number;
    activeJobs: number;
    reels: number;
    pageViews: number;
    hired: number;
  };
  series: {
    leadsDaily: DailyCount[];
    appsDaily: DailyCount[];
    revenueDaily: DailyRevenue[];
  };
  breakdowns: {
    leadsByType: NamedCount[];
    leadsBySource: NamedCount[];
    appsByStatus: NamedCount[];
    appsByJob: NamedCount[];
    purchasesByCourse: NamedCount[];
    topPages: NamedCount[];
  };
  funnel: NamedCount[];
};

export type AnalyticsJumpTab = "leads" | "applications" | "payments" | "students" | "marketing" | "jobs" | "reels";

function formatInr(n: number) {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

function shortDate(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <article className="analytics-card">
      <header className="analytics-card-head">
        <h3>{title}</h3>
        {subtitle ? <p>{subtitle}</p> : null}
      </header>
      <div className="analytics-card-body">{children}</div>
    </article>
  );
}

function StatCard({
  value,
  label,
  accent = "orange",
  onClick,
}: {
  value: number | string;
  label: string;
  accent?: "orange" | "green" | "ink" | "blue";
  onClick?: () => void;
}) {
  const className = `admin-stat admin-stat--${accent}` + (onClick ? " is-clickable" : "");
  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick} title="Open related records">
        <strong>{value}</strong>
        <span>{label}</span>
      </button>
    );
  }
  return (
    <div className={className}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

export function AdminAnalyticsPanel({
  data,
  days,
  onDaysChange,
  loading,
  onOpenTab,
}: {
  data: AdminAnalytics | null;
  days: number;
  onDaysChange: (days: number) => void;
  loading?: boolean;
  onOpenTab?: (tab: AnalyticsJumpTab) => void;
}) {
  if (!data && loading) {
    return <p className="admin-table-muted">Loading analytics…</p>;
  }
  if (!data) {
    return <p className="admin-table-muted">Analytics unavailable right now.</p>;
  }

  const { kpis, series, breakdowns, funnel } = data;
  const activitySeries = series.leadsDaily.map((row, i) => ({
    date: shortDate(row.date),
    leads: row.count,
    apps: series.appsDaily[i]?.count || 0,
  }));
  const revenueSeries = series.revenueDaily.map((row) => ({
    date: shortDate(row.date),
    amount: row.amount,
    orders: row.count,
  }));

  return (
    <section className="app-panel is-active analytics-panel">
      <div className="analytics-toolbar">
        <div>
          <p className="script-label" style={{ margin: 0 }}>
            Analytics desk
          </p>
          <p className="admin-table-muted" style={{ margin: "4px 0 0" }}>
            Revenue, leads, hiring, and traffic — last {data.rangeDays} days.
          </p>
        </div>
        <label className="analytics-range">
          Range
          <select value={days} onChange={(e) => onDaysChange(Number(e.target.value))}>
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={90}>90 days</option>
          </select>
        </label>
      </div>

      {onOpenTab ? (
        <div className="analytics-jumps" aria-label="Open related sections">
          <button type="button" className="button button-orange" onClick={() => onOpenTab("payments")}>
            Payments · {formatInr(kpis.revenueInr)}
          </button>
          <button type="button" className="button button-dark" onClick={() => onOpenTab("leads")}>
            Leads · {kpis.leadsTotal}
          </button>
          <button type="button" className="button" onClick={() => onOpenTab("applications")}>
            Applications · {kpis.appsTotal}
          </button>
          <button type="button" className="button" onClick={() => onOpenTab("students")}>
            Students · {kpis.studentsTotal}
          </button>
          <button type="button" className="button" onClick={() => onOpenTab("marketing")}>
            Marketing
          </button>
        </div>
      ) : null}

      <div className="admin-stats">
        <StatCard
          value={formatInr(kpis.revenueInr)}
          label={`Revenue · ${kpis.purchasesTotal} paid`}
          accent="orange"
          onClick={() => onOpenTab?.("payments")}
        />
        <StatCard
          value={kpis.leadsTotal}
          label={`Leads · ${kpis.leads7d} this week`}
          accent="green"
          onClick={() => onOpenTab?.("leads")}
        />
        <StatCard
          value={kpis.appsTotal}
          label={`Applications · ${kpis.apps7d} this week`}
          accent="ink"
          onClick={() => onOpenTab?.("applications")}
        />
        <StatCard
          value={`${kpis.studentsComplete}/${kpis.studentsTotal}`}
          label="Profiles complete"
          accent="blue"
          onClick={() => onOpenTab?.("students")}
        />
      </div>

      <div className="admin-stats analytics-stats-second">
        <StatCard
          value={formatInr(kpis.revenueWindow)}
          label={`Revenue in range (${data.rangeDays}d)`}
          accent="orange"
          onClick={() => onOpenTab?.("payments")}
        />
        <StatCard
          value={kpis.activeJobs}
          label="Active jobs"
          accent="green"
          onClick={() => onOpenTab?.("jobs")}
        />
        <StatCard
          value={kpis.hired}
          label="Hired"
          accent="ink"
          onClick={() => onOpenTab?.("applications")}
        />
        <StatCard
          value={kpis.pageViews}
          label="Page views (tracked)"
          accent="blue"
          onClick={() => onOpenTab?.("marketing")}
        />
      </div>

      <div className="analytics-grid">
        <ChartCard title="Leads & applications" subtitle={`Daily volume · last ${data.rangeDays} days`}>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={activitySeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8e2da" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Area type="monotone" dataKey="leads" stroke="#ff662a" fill="#ffd4c2" name="Leads" />
              <Area type="monotone" dataKey="apps" stroke="#2f9e7b" fill="#c8ebe0" name="Applications" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Revenue" subtitle={`Paid orders · ${formatInr(kpis.revenueWindow)} in range`}>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={revenueSeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8e2da" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => formatInr(v)} />
              <Bar dataKey="amount" fill="#ff662a" name="INR" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Leads by type" subtitle="Signup · apply · login · more">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={breakdowns.leadsByType}
                dataKey="value"
                nameKey="label"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={2}
              >
                {breakdowns.leadsByType.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Applications by status" subtitle="Hiring funnel">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={breakdowns.appsByStatus} layout="vertical" margin={{ left: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8e2da" />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="label" width={90} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#ff662a" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Applications by role" subtitle="Which openings pull volume">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={breakdowns.appsByJob}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8e2da" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={60} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#3b6ea5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Course purchases" subtitle="Paid course mix">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={breakdowns.purchasesByCourse}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8e2da" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={60} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#2f9e7b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Traffic funnel" subtitle="Views → leads → hire / pay">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={funnel}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8e2da" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#1e1e1e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Top pages" subtitle="Cumulative tracked views">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={breakdowns.topPages} layout="vertical" margin={{ left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8e2da" />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="label" width={110} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#ffde7b" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </section>
  );
}
