"use client";

import { useState } from "react";
import { csFetch } from "@/lib/cybersync/client";

export default function CollegePartnerPage() {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    collegeName: "",
    university: "",
    city: "",
    state: "Telangana",
    website: "",
    contactName: "",
    officialEmail: "",
    phone: "",
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      await csFetch("/api/cybersync/colleges/request", { method: "POST", body: JSON.stringify(form) });
      setMsg("Request received. Syncpedia will verify and follow up.");
      setForm({ ...form, collegeName: "", officialEmail: "", phone: "", contactName: "" });
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not submit.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="cs-section">
      <div className="cs-shell">
        <p className="cs-kicker">College partnership</p>
        <h2>Bring CyberSync to your campus</h2>
        <p className="cs-sub">
          Give your students a chance to test cybersecurity thinking, compete on the monthly leaderboard, and qualify
          for scholarships into the 14-week cohort.
        </p>
        <div className="cs-grid-3">
          {[
            ["Monthly challenge", "Entrance assessment for engineering students."],
            ["College leaderboard", "Visibility for your institution across TG + AP."],
            ["Scholarship", "Top performers earn cohort scholarships."],
            ["14-week cohort", "Hands-on professional program."],
            ["Team capstone", "3-person teams, real security work."],
            ["Internship opportunity", "Top 2 teams — performance-based."],
          ].map(([t, d]) => (
            <article className="cs-card" key={t}>
              <h3>{t}</h3>
              <p>{d}</p>
            </article>
          ))}
        </div>
        <h3 style={{ marginTop: 28 }}>Request college profile</h3>
        <form className="cs-form" style={{ marginTop: 12 }} onSubmit={submit}>
          <div className="cs-form-grid">
            <label>
              College name
              <input required value={form.collegeName} onChange={(e) => setForm({ ...form, collegeName: e.target.value })} />
            </label>
            <label>
              University
              <input value={form.university} onChange={(e) => setForm({ ...form, university: e.target.value })} />
            </label>
            <label>
              City
              <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </label>
            <label>
              State
              <select value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}>
                <option>Telangana</option>
                <option>Andhra Pradesh</option>
              </select>
            </label>
            <label>
              Website
              <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </label>
            <label>
              Contact name
              <input value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
            </label>
            <label>
              Official email
              <input
                type="email"
                value={form.officialEmail}
                onChange={(e) => setForm({ ...form, officialEmail: e.target.value })}
              />
            </label>
            <label>
              Phone
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </label>
          </div>
          <button className="cs-btn cs-btn-orange" type="submit" disabled={busy}>
            {busy ? "Sending…" : "Partner with CyberSync"}
          </button>
          {msg ? <p>{msg}</p> : null}
        </form>
      </div>
    </section>
  );
}
