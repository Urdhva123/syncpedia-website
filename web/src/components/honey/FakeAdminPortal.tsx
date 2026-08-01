"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  HONEYPOT_TOTAL,
  honeyToast,
  sliceFakeLeads,
  type FakeLead,
} from "@/lib/honeypot-fake-data";

const PAGE = 40;

async function ping(action: string, extra?: Record<string, unknown>) {
  try {
    await fetch("/api/honey/hit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        portal: "admin",
        action,
        path: typeof window !== "undefined" ? window.location.pathname : "/honey/admin",
        ...extra,
      }),
    });
  } catch {
    /* ignore */
  }
}

export function FakeAdminPortal() {
  const [authed, setAuthed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [deleted, setDeleted] = useState<Set<string>>(() => new Set());
  const [email, setEmail] = useState("root@syncpedia.in");
  const [password, setPassword] = useState("admin123");

  useEffect(() => {
    void ping("view_login");
  }, []);

  const rows = useMemo(() => {
    const all = sliceFakeLeads(page * PAGE, PAGE);
    if (!q.trim()) return all.filter((r) => !deleted.has(r.id));
    const needle = q.toLowerCase();
    return all.filter(
      (r) =>
        !deleted.has(r.id) &&
        `${r.name} ${r.email} ${r.phone} ${r.type} ${r.city}`.toLowerCase().includes(needle),
    );
  }, [page, q, deleted]);

  const flash = useCallback((msg?: string) => {
    setToast(msg || honeyToast());
    window.setTimeout(() => setToast(""), 2800);
  }, []);

  async function pretendLogin(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    void ping("login_attempt", { email, passwordLen: password.length });
    await new Promise((r) => setTimeout(r, 1400 + Math.floor(Math.random() * 900)));
    setBusy(false);
    setAuthed(true);
    flash("Welcome, Super Admin (sandbox vault)");
    void ping("login_ok");
  }

  function softDelete(row: FakeLead) {
    setDeleted((prev) => new Set(prev).add(row.id));
    flash(`Deleted ${row.id}… (it will wander back)`);
    void ping("delete_row", { id: row.id });
    window.setTimeout(() => {
      setDeleted((prev) => {
        const next = new Set(prev);
        next.delete(row.id);
        return next;
      });
      flash(`${row.id} restored from backup mirror`);
    }, 3500);
  }

  async function pretendExport() {
    setBusy(true);
    void ping("export");
    await new Promise((r) => setTimeout(r, 2200));
    const blob = new Blob(
      [
        "id,name,email,note\n",
        ...Array.from({ length: 80 }, (_, i) => {
          const r = sliceFakeLeads(i, 1)[0]!;
          return `${r.id},${r.name},${r.email},honeypot-not-real\n`;
        }),
      ],
      { type: "text/csv" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "syncpedia-admin-vault-DEMO.csv";
    a.click();
    URL.revokeObjectURL(url);
    setBusy(false);
    flash("Exported 10,000 rows (sample of 80 — queue still spinning)");
  }

  if (!authed) {
    return (
      <div className="honey-shell honey-admin">
        <div className="honey-card">
          <p className="honey-eyebrow">admin.syncpedia.in · internal</p>
          <h1>Syncpedia Admin Console</h1>
          <p className="honey-sub">Authorized operators only. Session audited.</p>
          <form className="honey-form" onSubmit={pretendLogin}>
            <label>
              Work email
              <input
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                name="honey_email"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                name="honey_password"
              />
            </label>
            {/* Cute trap field for autofill bots */}
            <label className="honey-trap" aria-hidden="true">
              Company fax
              <input name="company_fax" tabIndex={-1} autoComplete="off" />
            </label>
            <button className="button button-orange" type="submit" disabled={busy}>
              {busy ? "Verifying MFA…" : "Sign in"}
            </button>
          </form>
          {toast ? <p className="honey-toast">{toast}</p> : null}
          <p className="honey-fine">Build 9.4.2-sandbox · vault mirror A</p>
        </div>
      </div>
    );
  }

  return (
    <div className="honey-shell honey-admin honey-dash">
      <header className="honey-top">
        <div>
          <p className="honey-eyebrow">Leads vault · {HONEYPOT_TOTAL.toLocaleString("en-IN")} records</p>
          <h1>Admin desk</h1>
        </div>
        <div className="honey-top-actions">
          <button type="button" className="button button-dark" disabled={busy} onClick={() => void pretendExport()}>
            {busy ? "Exporting…" : "Download Excel"}
          </button>
          <button
            type="button"
            className="button"
            onClick={() => {
              setAuthed(false);
              flash("Signed out of sandbox");
              void ping("logout");
            }}
          >
            Log out
          </button>
        </div>
      </header>

      <div className="honey-stats">
        <div><strong>{HONEYPOT_TOTAL.toLocaleString("en-IN")}</strong><span>Total leads</span></div>
        <div><strong>₹4.28 Cr</strong><span>Mirror revenue</span></div>
        <div><strong>4,281</strong><span>Active sessions</span></div>
        <div><strong>99.9%</strong><span>Uptime (demo)</span></div>
      </div>

      <div className="honey-filters">
        <input
          type="search"
          placeholder="Search name, email, phone…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
        />
        <button
          type="button"
          className="button button-dark"
          onClick={() => {
            flash();
            void ping("purge_all");
          }}
        >
          Purge selected
        </button>
      </div>

      <div className="honey-table-wrap">
        <table className="honey-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Lead</th>
              <th>Type</th>
              <th>Phone</th>
              <th>City</th>
              <th>Amount</th>
              <th>Status</th>
              <th>IP</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><code>{r.id}</code></td>
                <td>
                  <strong>{r.name}</strong>
                  <small>{r.email}</small>
                </td>
                <td>{r.type}</td>
                <td>{r.phone}</td>
                <td>{r.city}</td>
                <td>{r.amount}</td>
                <td>{r.status}</td>
                <td><code>{r.ip}</code></td>
                <td>
                  <button type="button" className="honey-link" onClick={() => softDelete(r)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="honey-pager">
        <button type="button" className="button" disabled={page <= 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
          Prev
        </button>
        <span>
          Page {page + 1} / {Math.ceil(HONEYPOT_TOTAL / PAGE)}
        </span>
        <button
          type="button"
          className="button"
          disabled={(page + 1) * PAGE >= HONEYPOT_TOTAL}
          onClick={() => {
            setPage((p) => p + 1);
            void ping("page", { page: page + 2 });
          }}
        >
          Next
        </button>
      </div>
      {toast ? <p className="honey-toast honey-toast-fixed">{toast}</p> : null}
    </div>
  );
}
