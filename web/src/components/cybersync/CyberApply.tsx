"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  CyberCollegeCombobox,
  type CyberCollege,
} from "@/components/cybersync/CyberCollegeCombobox";
import { csFetch, setCsToken, useCyberBase } from "@/lib/cybersync/client";
import { cyberHref } from "@/lib/cybersync/paths";

function FieldLabel({ children, required }: { children: ReactNode; required?: boolean }) {
  return (
    <span>
      {children}
      {required ? (
        <span className="cs-req" aria-hidden="true">
          *
        </span>
      ) : null}
    </span>
  );
}

export function CyberApply({ base: baseProp }: { base?: string }) {
  const hostBase = useCyberBase();
  const base = baseProp ?? hostBase;
  const h = (p: string) => cyberHref(p, base);
  const [cycleLabel, setCycleLabel] = useState("");
  const [copy, setCopy] = useState({
    applyKicker: "Cohort application",
    applyTitle: "Apply for the next cohort",
    applyIntro: "Fill in your details to join the cohort track. Fields marked * are required.",
  });
  const [pickedCollege, setPickedCollege] = useState<CyberCollege | null>(null);
  const [addingNewCollege, setAddingNewCollege] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    collegeId: "",
    collegeName: "",
    city: "Hyderabad",
    state: "Telangana",
    degree: "B.Tech / B.E.",
    branch: "",
    year: "2027",
  });
  const needsNewCollege = addingNewCollege && !form.collegeId;

  useEffect(() => {
    void csFetch<{ cycle: { label: string } }>("/api/cybersync/cycle")
      .then((d) => setCycleLabel(d.cycle.label))
      .catch(() => undefined);
    void csFetch<{
      content: { applyKicker?: string; applyTitle?: string; applyIntro?: string };
    }>("/api/cybersync/content")
      .then((r) => {
        const c = r.content || {};
        setCopy({
          applyKicker: c.applyKicker || "Cohort application",
          applyTitle: c.applyTitle || "Apply for the next cohort",
          applyIntro: c.applyIntro || "Fill in your details to join the cohort track. Fields marked * are required.",
        });
      })
      .catch(() => undefined);
  }, []);

  function validate(): string | null {
    if (!form.name.trim() || form.name.trim().length < 2) return "Please enter your full name.";
    if (!form.email.trim().includes("@")) return "Please enter a valid email.";
    if (!form.phone.trim() || form.phone.replace(/\D/g, "").length < 10) {
      return "Please enter a valid 10-digit phone number.";
    }
    if (!form.collegeId) {
      if (!form.collegeName.trim() || form.collegeName.trim().length < 3) {
        return "Select a college, or enter a new college name.";
      }
      if (!form.city.trim()) return "City is required for a new college.";
      if (!form.state.trim()) return "State is required for a new college.";
    }
    if (!form.degree.trim()) return "Degree is required.";
    if (!form.branch.trim()) return "Branch is required.";
    if (!form.year.trim()) return "Graduation year is required.";
    return null;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err = validate();
    if (err) {
      setMsg(err);
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      const data = await csFetch<{ token: string }>("/api/cybersync/register", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          collegeName: form.collegeId ? undefined : form.collegeName.trim(),
        }),
      });
      setCsToken(data.token);
      setMsg("Application saved. Welcome to the CyberSync cohort track.");
      window.location.href = h("/cohort");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not submit application.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="cs-section">
      <div className="cs-shell">
        <p className="cs-kicker">{copy.applyKicker}</p>
        <h2>
          {copy.applyTitle.includes("next")
            ? copy.applyTitle.replace(/next/i, cycleLabel || "next")
            : copy.applyTitle}
        </h2>
        <p className="cs-sub">{copy.applyIntro}</p>
        <form className="cs-form" onSubmit={onSubmit} noValidate>
          <div className="cs-form-grid">
            <label>
              <FieldLabel required>Full name</FieldLabel>
              <input
                required
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              <FieldLabel required>Email</FieldLabel>
              <input
                required
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </label>
            <label>
              <FieldLabel required>Phone</FieldLabel>
              <input
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="10-digit mobile"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </label>
          </div>

          <CyberCollegeCombobox
            collegeId={form.collegeId}
            selected={pickedCollege}
            statusId="cs-apply-college-status"
            onSelect={(c) => {
              setAddingNewCollege(false);
              setPickedCollege(c);
              setForm({
                ...form,
                collegeId: c.id,
                collegeName: "",
                city: c.city || form.city,
                state: c.state || form.state,
              });
            }}
            onClearSelection={() => {
              setPickedCollege(null);
              setForm({ ...form, collegeId: "", collegeName: form.collegeName });
            }}
            onRequestAddNew={() => setAddingNewCollege(true)}
          />

          {needsNewCollege ? (
            <div className="cs-form-grid">
              <label>
                <FieldLabel required>New college name</FieldLabel>
                <input
                  required
                  value={form.collegeName}
                  onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
                  placeholder="If not listed"
                />
              </label>
              <label>
                <FieldLabel required>City</FieldLabel>
                <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </label>
              <label>
                <FieldLabel required>State</FieldLabel>
                <select required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}>
                  <option value="Telangana">Telangana</option>
                  <option value="Andhra Pradesh">Andhra Pradesh</option>
                </select>
              </label>
            </div>
          ) : null}

          <div className="cs-form-grid">
            <label>
              <FieldLabel required>Degree</FieldLabel>
              <input required value={form.degree} onChange={(e) => setForm({ ...form, degree: e.target.value })} />
            </label>
            <label>
              <FieldLabel required>Branch</FieldLabel>
              <input
                required
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                placeholder="CSE / ECE / IT…"
              />
            </label>
            <label>
              <FieldLabel required>Graduation year</FieldLabel>
              <input required value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
            </label>
          </div>

          <button className="cs-btn cs-btn-lime" type="submit" disabled={busy}>
            {busy ? "Saving…" : <>Apply <span aria-hidden="true">›</span></>}
          </button>
          {msg ? <p className={msg.startsWith("Application") ? undefined : "cs-form-error"}>{msg}</p> : null}
        </form>
      </div>
    </section>
  );
}
