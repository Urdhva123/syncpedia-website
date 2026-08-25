"use client";

import { useState } from "react";

type PurchaseRow = {
  id: string;
  email: string;
  name?: string;
  slug: string;
  title?: string;
  orderId?: string;
  paymentId?: string;
  amount: number;
  currency?: string;
  status?: string;
  createdAt: string;
};

function StatCard({
  value,
  label,
  accent = "orange",
  onClick,
  active = false,
}: {
  value: number | string;
  label: string;
  accent?: "orange" | "green" | "ink" | "blue";
  onClick?: () => void;
  active?: boolean;
}) {
  const className =
    `admin-stat admin-stat--${accent}` +
    (onClick ? " is-clickable" : "") +
    (active ? " is-active" : "");
  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick} aria-pressed={active} title="Show related records">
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

function formatInr(n: number) {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

export function AdminPaymentsPanel({
  purchases,
  query,
  onQuery,
}: {
  purchases: PurchaseRow[];
  query: string;
  onQuery: (q: string) => void;
}) {
  const q = query.trim().toLowerCase();
  const [kpi, setKpi] = useState<"all" | "paid">("all");
  const paid = purchases.filter((p) => String(p.status || "paid") === "paid");
  const revenue = paid.reduce((n, p) => n + Number(p.amount || 0), 0);
  const filtered = purchases.filter((p) => {
    if (kpi === "paid" && String(p.status || "paid") !== "paid") return false;
    if (!q) return true;
    const hay = `${p.name} ${p.email} ${p.slug} ${p.title} ${p.paymentId} ${p.orderId}`.toLowerCase();
    return hay.includes(q);
  });

  return (
    <section className="app-panel is-active">
      <div className="admin-stats">
        <StatCard
          value={purchases.length}
          label="Orders"
          accent="orange"
          active={kpi === "all"}
          onClick={() => {
            setKpi("all");
            document.getElementById("admin-payments-table")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
        <StatCard
          value={paid.length}
          label="Paid"
          accent="green"
          active={kpi === "paid"}
          onClick={() => {
            setKpi("paid");
            document.getElementById("admin-payments-table")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
        <StatCard
          value={formatInr(revenue)}
          label="Revenue"
          accent="ink"
          active={kpi === "paid"}
          onClick={() => {
            setKpi("paid");
            document.getElementById("admin-payments-table")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
        <StatCard
          value={new Set(paid.map((p) => p.email)).size}
          label="Paying students"
          accent="blue"
          active={kpi === "paid"}
          onClick={() => {
            setKpi("paid");
            document.getElementById("admin-payments-table")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
      </div>
      <div className="admin-filters">
        <input
          type="search"
          placeholder="Search purchases…"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
      </div>
      <div className="admin-table-wrap" id="admin-payments-table">
        {filtered.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Buyer</th>
                <th>Course</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Payment</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id || p.paymentId}>
                  <td>
                    <strong>{p.name || "—"}</strong>
                    <small>{p.email}</small>
                  </td>
                  <td>
                    {p.title || p.slug}
                    <br />
                    <small>{p.slug}</small>
                  </td>
                  <td>{formatInr(Number(p.amount || 0))}</td>
                  <td>
                    <span
                      className={`admin-pill admin-pill--${
                        String(p.status || "paid") === "paid" ? "green" : "neutral"
                      }`}
                    >
                      {p.status || "paid"}
                    </span>
                  </td>
                  <td>
                    <small>{p.paymentId || "—"}</small>
                  </td>
                  <td className="admin-table-muted">{new Date(p.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="admin-empty">
            <strong>No purchases yet</strong>
            <p>Razorpay-verified course buys will list here with amount and payment id.</p>
          </div>
        )}
      </div>
    </section>
  );
}
