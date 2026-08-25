"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { appsApiBase } from "@/lib/api";
import { writeStudentSession, type StudentSession } from "@/lib/session";

export type StudentProfile = {
  id?: string;
  studentId?: string;
  email: string;
  name: string;
  phone: string;
  college: string;
  passoutYear: string;
  degree: string;
  resumeName: string;
  picture?: string;
  complete: boolean;
};

const SAFE = "Something went wrong. Please try again shortly.";

const YEARS = Array.from({ length: 16 }, (_, i) => String(2035 - i));

const DEGREES = [
  "B.Tech / B.E.",
  "B.Sc",
  "BCA",
  "BBA",
  "M.Tech / M.E.",
  "M.Sc",
  "MCA",
  "MBA",
  "Diploma",
  "Other",
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("read failed"));
    reader.readAsDataURL(file);
  });
}

export function StudentProfileGate({
  session,
  onComplete,
}: {
  session: StudentSession;
  onComplete: (profile: StudentProfile) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [name, setName] = useState(session.name || "");
  const [phone, setPhone] = useState(session.phone || "");
  const [college, setCollege] = useState("");
  const [passoutYear, setPassoutYear] = useState("");
  const [degree, setDegree] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [existingResume, setExistingResume] = useState("");

  const headers = useMemo(
    () => ({
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.token}`,
      "X-Student-Email": session.email,
    }),
    [session.email, session.token],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${appsApiBase()}/api/students/profile`, { headers });
        const data = (await res.json().catch(() => ({}))) as {
          complete?: boolean;
          profile?: StudentProfile | null;
          error?: string;
        };
        if (cancelled) return;
        if (res.status === 401) {
          setStatus("Please sign in again.");
          setLoading(false);
          return;
        }
        if (res.ok && data.complete && data.profile) {
          onComplete(data.profile);
          return;
        }
        if (data.profile) {
          setName(data.profile.name || session.name || "");
          setPhone(data.profile.phone || session.phone || "");
          setCollege(data.profile.college || "");
          setPassoutYear(data.profile.passoutYear || "");
          setDegree(data.profile.degree || "");
          setExistingResume(data.profile.resumeName || "");
        }
      } catch {
        console.error("[Syncpedia] student profile load");
        if (!cancelled) setStatus(SAFE);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [headers, onComplete, session.name, session.phone]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatus("Saving your details…");
    try {
      if (college.trim().length < 2) {
        setStatus("Please enter your college name.");
        setSaving(false);
        return;
      }
      if (!resumeFile && !existingResume) {
        setStatus("Please upload your resume.");
        setSaving(false);
        return;
      }

      const body: Record<string, string> = {
        name: name.trim(),
        phone: phone.trim(),
        college: college.trim(),
        passoutYear,
        degree,
        picture: session.picture || "",
      };

      if (resumeFile) {
        if (resumeFile.size > 5 * 1024 * 1024) {
          setStatus("Resume must be under 5 MB.");
          setSaving(false);
          return;
        }
        body.resumeBase64 = await fileToBase64(resumeFile);
        body.resumeName = resumeFile.name;
        body.resumeMime = resumeFile.type || "application/pdf";
      }

      const res = await fetch(`${appsApiBase()}/api/students/profile`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        complete?: boolean;
        profile?: StudentProfile;
        error?: string;
      };
      if (!res.ok || !data.profile?.complete) {
        console.error("[Syncpedia] student profile save", data);
        setStatus(data.error || SAFE);
        setSaving(false);
        return;
      }

      writeStudentSession({
        ...session,
        name: data.profile.name,
        phone: data.profile.phone,
        studentId: data.profile.studentId || session.studentId,
      });
      onComplete(data.profile);
    } catch {
      console.error("[Syncpedia] student profile save");
      setStatus(SAFE);
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="student-profile-gate" role="dialog" aria-modal="true" aria-labelledby="profile-gate-title">
        <div className="student-profile-gate-scrim" />
        <div className="student-profile-gate-dialog">
          <p className="student-profile-gate-loading">Loading your profile…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="student-profile-gate" role="dialog" aria-modal="true" aria-labelledby="profile-gate-title">
      <div className="student-profile-gate-scrim" />
      <div className="student-profile-gate-dialog">
        <p className="script-label">Required</p>
        <h2 id="profile-gate-title">Complete your student profile</h2>
        <p className="student-profile-gate-sub">
          College is required, along with your degree and resume. Fill every field to unlock your
          dashboard.
        </p>
        <form className="student-profile-form" onSubmit={submit}>
          <label>
            Full name
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} autoComplete="name" />
          </label>
          <label>
            Email
            <input value={session.email} readOnly disabled />
          </label>
          <label>
            Phone number
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              inputMode="numeric"
              maxLength={15}
              placeholder="10-digit mobile"
              autoComplete="tel"
            />
          </label>
          <label>
            College / university <span className="apply-required">*</span>
            <input
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              required
              minLength={2}
              maxLength={160}
              placeholder="Your college / university"
              autoComplete="organization"
              aria-required="true"
            />
          </label>
          <div className="student-profile-form-row">
            <label>
              Pass-out year
              <select value={passoutYear} onChange={(e) => setPassoutYear(e.target.value)} required>
                <option value="">Select year</option>
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Degree
              <select value={degree} onChange={(e) => setDegree(e.target.value)} required>
                <option value="">Select degree</option>
                {DEGREES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Resume (PDF / DOC / DOCX, max 5 MB)
            <input
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
              required={!existingResume}
            />
            {existingResume && !resumeFile ? (
              <span className="student-profile-resume-hint">Current file: {existingResume}</span>
            ) : null}
          </label>
          <button type="submit" className="button button-orange" disabled={saving}>
            {saving ? "Saving…" : "Save & continue"}
          </button>
          {status ? (
            <p className="student-profile-gate-status" role="status">
              {status}
            </p>
          ) : null}
        </form>
      </div>
    </div>
  );
}

export function StudentProfileCard({ profile }: { profile: StudentProfile }) {
  return (
    <section className="student-profile-card" aria-label="Your profile">
      <div className="student-profile-card-head">
        <p className="script-label">Your details</p>
        <h2>Student profile</h2>
      </div>
      <dl className="student-profile-dl">
        <div>
          <dt>Student ID</dt>
          <dd className="student-id-value">{profile.studentId || "—"}</dd>
        </div>
        <div>
          <dt>Name</dt>
          <dd>{profile.name}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{profile.email}</dd>
        </div>
        <div>
          <dt>Phone</dt>
          <dd>{profile.phone}</dd>
        </div>
        <div>
          <dt>College</dt>
          <dd>{profile.college}</dd>
        </div>
        <div>
          <dt>Pass-out year</dt>
          <dd>{profile.passoutYear}</dd>
        </div>
        <div>
          <dt>Degree</dt>
          <dd>{profile.degree}</dd>
        </div>
        <div>
          <dt>Resume</dt>
          <dd>{profile.resumeName || "—"}</dd>
        </div>
      </dl>
    </section>
  );
}
