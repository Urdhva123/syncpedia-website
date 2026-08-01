"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BuyCourseButton } from "@/components/checkout/BuyCourseButton";
import { OpenCurriculumButton } from "@/components/courses/CurriculumPdfViewer";
import { hasCurriculumPdf } from "@/data/curricula";
import { COURSES } from "@/data/courses";
import { type Job } from "@/data/jobs";
import { ROADMAP_SUGGESTIONS } from "@/data/roadmaps";
import {
  fetchMyCourseSlugs,
  fetchRoadmapMock,
  roadmapMatch,
  roadmapProgress,
  roadmapSelect,
  submitRoadmapMock,
  type BuiltRoadmapPath,
  type CertificateRow,
  type ProgressRow,
  type PublicMockTest,
  type RankedTrack,
  type SelfLevel,
} from "@/lib/roadmap-api";
import { readStudentSession } from "@/lib/session";

const SELF_LEVELS: { id: SelfLevel; label: string; hint: string }[] = [
  { id: "beginner", label: "Beginner", hint: "Starting from foundations" },
  { id: "some", label: "Some experience", hint: "Skip pure basics" },
  { id: "advanced", label: "Advanced", hint: "Jump to higher rungs" },
];

type ChatItem = {
  id: string;
  role: "user" | "assistant" | "system";
  text: string;
  tracks?: RankedTrack[];
  promptSelfLevel?: boolean;
  pendingTrackId?: string;
};

function LevelMockPanel({
  trackId,
  levelId,
  preview,
}: {
  trackId: string;
  levelId: string;
  preview?: PublicMockTest;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [mock, setMock] = useState<PublicMockTest | null>(preview || null);
  const [best, setBest] = useState<{ score: number; passed: boolean } | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<{
    score: number;
    passed: boolean;
    correctCount: number;
    total: number;
  } | null>(null);

  const start = async () => {
    const session = readStudentSession();
    if (!session) {
      setError("Please sign in again.");
      return;
    }
    setOpen(true);
    setError("");
    setResult(null);
    setAnswers({});
    if (mock?.questions?.length) return;
    setLoading(true);
    try {
      const data = await fetchRoadmapMock(session, trackId, levelId);
      setMock(data.mock);
      setBest(data.bestScore);
    } catch (err) {
      console.error("[roadmap] mock load", err);
      setError("Something went wrong. Please try again shortly.");
    } finally {
      setLoading(false);
    }
  };

  const submit = async () => {
    const session = readStudentSession();
    if (!session || !mock) return;
    const payload = mock.questions.map((q) => ({
      questionId: q.id,
      selectedIndex: answers[q.id] ?? -1,
    }));
    if (payload.some((a) => a.selectedIndex < 0)) {
      setError("Please answer every question before submitting.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const data = await submitRoadmapMock(session, trackId, levelId, payload);
      setResult({
        score: data.score,
        passed: data.passed,
        correctCount: data.correctCount,
        total: data.total,
      });
      setBest(data.bestScore);
    } catch (err) {
      console.error("[roadmap] mock submit", err);
      setError("Something went wrong. Please try again shortly.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="roadmap-mock-block">
      <div className="roadmap-section-head">
        <h4>Mock test</h4>
        {best ? (
          <span className={`roadmap-mock-badge ${best.passed ? "is-pass" : "is-fail"}`}>
            Best {best.score}%
          </span>
        ) : null}
      </div>
      <p className="roadmap-section-hint">
        {preview?.title || "Short MCQ check"} · pass at {preview?.passScore ?? 70}%
      </p>
      {!open ? (
        <button type="button" className="button button-dark roadmap-mock-start" onClick={() => void start()}>
          Start mock
        </button>
      ) : null}
      {open ? (
        <div className="roadmap-mock-panel">
          {loading ? <p className="roadmap-section-hint">Loading questions…</p> : null}
          {error ? <p className="roadmap-mock-error">{error}</p> : null}
          {result ? (
            <div className={`roadmap-mock-result ${result.passed ? "is-pass" : "is-fail"}`}>
              <strong>
                {result.passed ? "Passed" : "Keep practicing"} — {result.score}%
              </strong>
              <span>
                {result.correctCount}/{result.total} correct
              </span>
              <button
                type="button"
                className="button button-orange"
                onClick={() => {
                  setResult(null);
                  setAnswers({});
                }}
              >
                Retry
              </button>
            </div>
          ) : mock?.questions?.length && !loading ? (
            <>
              <ol className="roadmap-mock-questions">
                {mock.questions.map((q, qi) => (
                  <li key={q.id}>
                    <p>
                      {qi + 1}. {q.prompt}
                    </p>
                    <div className="roadmap-mock-options" role="radiogroup" aria-label={`Question ${qi + 1}`}>
                      {q.options.map((opt, oi) => (
                        <label key={`${q.id}-${oi}`}>
                          <input
                            type="radio"
                            name={q.id}
                            checked={answers[q.id] === oi}
                            onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </li>
                ))}
              </ol>
              <button
                type="button"
                className="button button-orange"
                disabled={submitting}
                onClick={() => void submit()}
              >
                {submitting ? "Submitting…" : "Submit mock"}
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function RoadmapBuilder({
  initialQuery = "",
  jobs,
}: {
  initialQuery?: string;
  jobs: Job[];
}) {
  const [draft, setDraft] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Tell me the role or skill you’re aiming for — I’ll match related Syncpedia career tracks and build a visual skill ladder.",
    },
  ]);
  const [pendingTrackId, setPendingTrackId] = useState<string | null>(null);
  const [selfLevel, setSelfLevel] = useState<SelfLevel>("beginner");
  const [roadmap, setRoadmap] = useState<BuiltRoadmapPath | null>(null);
  const [progress, setProgress] = useState<ProgressRow[]>([]);
  const [certificates, setCertificates] = useState<CertificateRow[]>([]);
  const [ownedSlugs, setOwnedSlugs] = useState<string[]>([]);
  const threadRef = useRef<HTMLDivElement>(null);
  const bootstrapped = useRef(false);

  const doneSet = useMemo(() => {
    const s = new Set<string>();
    for (const p of progress) {
      if (p.done) s.add(`${p.levelId}:${p.taskId}`);
    }
    return s;
  }, [progress]);

  const scrollThread = useCallback(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  useEffect(() => {
    scrollThread();
  }, [messages, roadmap, loading, scrollThread]);

  useEffect(() => {
    const session = readStudentSession();
    if (!session) return;
    fetchMyCourseSlugs(session).then(setOwnedSlugs).catch(() => setOwnedSlugs([]));
  }, []);

  const pushAssistant = useCallback((item: Omit<ChatItem, "id" | "role"> & { id?: string }) => {
    setMessages((prev) => [
      ...prev,
      { id: item.id || `a-${Date.now()}-${Math.random().toString(16).slice(2)}`, role: "assistant", ...item },
    ]);
  }, []);

  const runMatch = useCallback(
    async (query: string) => {
      const session = readStudentSession();
      if (!session) {
        setStatus("Please sign in again.");
        return;
      }
      const q = query.trim();
      if (!q) return;

      setLoading(true);
      setStatus("");
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: "user", text: q },
      ]);
      setDraft("");

      try {
        const data = await roadmapMatch(session, q, conversationId);
        setConversationId(data.conversationId);
        pushAssistant({
          id: data.message?.id || `a-${Date.now()}`,
          text: data.messageText || data.message?.content?.text || "Here are related tracks.",
          tracks: data.tracks,
          promptSelfLevel: false,
        });
        setPendingTrackId(null);
        setRoadmap(null);
      } catch (err) {
        console.error("[roadmap] match", err);
        setStatus("Something went wrong. Please try again shortly.");
        pushAssistant({
          text: "I couldn’t match that right now. Try another role keyword — like full-stack, AI, or data analyst.",
        });
      } finally {
        setLoading(false);
      }
    },
    [conversationId, pushAssistant],
  );

  useEffect(() => {
    if (bootstrapped.current) return;
    if (!initialQuery.trim()) return;
    bootstrapped.current = true;
    void runMatch(initialQuery);
  }, [initialQuery, runMatch]);

  const onPickTrack = (trackId: string) => {
    setPendingTrackId(trackId);
    pushAssistant({
      text: "How much experience do you already have on this path?",
      promptSelfLevel: true,
      pendingTrackId: trackId,
    });
  };

  const onPickSelfLevel = async (level: SelfLevel, trackId: string) => {
    const session = readStudentSession();
    if (!session) {
      setStatus("Please sign in again.");
      return;
    }
    setSelfLevel(level);
    setLoading(true);
    setStatus("");
    setMessages((prev) => [
      ...prev,
      {
        id: `u-level-${Date.now()}`,
        role: "user",
        text: SELF_LEVELS.find((s) => s.id === level)?.label || level,
      },
    ]);

    try {
      const data = await roadmapSelect(session, {
        trackId,
        selfLevel: level,
        conversationId,
      });
      setConversationId(data.conversationId);
      setRoadmap(data.roadmap);
      setProgress(data.progress || []);
      setCertificates(data.certificates || []);
      setOwnedSlugs(data.roadmap.ownedCourseSlugs || []);
      setPendingTrackId(null);
      pushAssistant({
        id: data.message?.id,
        text: data.messageText || data.message?.content?.text || "Here’s your skill ladder.",
      });
    } catch (err) {
      console.error("[roadmap] select", err);
      setStatus("Something went wrong. Please try again shortly.");
    } finally {
      setLoading(false);
    }
  };

  const toggleTask = async (levelId: string, taskId: string, nextDone: boolean) => {
    if (!roadmap) return;
    const session = readStudentSession();
    if (!session) {
      setStatus("Please sign in again.");
      return;
    }
    setStatus("");
    try {
      const data = await roadmapProgress(session, {
        trackId: roadmap.trackId,
        levelId,
        taskId,
        done: nextDone,
        selfLevel,
      });
      setProgress(data.allProgress || []);
      if (data.certificates) setCertificates(data.certificates);
      if (data.certificate) {
        pushAssistant({ text: data.messageText || `Milestone unlocked: ${data.certificate.title}` });
      }
    } catch (err) {
      console.error("[roadmap] progress", err);
      setStatus("Something went wrong. Please try again shortly.");
    }
  };

  const courseBySlug = (slug: string) => COURSES.find((c) => c.slug === slug);

  const relatedJobs = useMemo(() => {
    if (!roadmap) return jobs.slice(0, 3);
    const keys = [roadmap.title, ...roadmap.levels.flatMap((l) => l.jobTitles)]
      .join(" ")
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 3);
    const scored = jobs.map((job) => {
      const hay = `${job.title} ${job.about}`.toLowerCase();
      const score = keys.reduce((acc, k) => acc + (hay.includes(k) ? 1 : 0), 0);
      return { job, score };
    });
    scored.sort((a, b) => b.score - a.score);
    const matched = scored.filter((s) => s.score > 0).map((s) => s.job);
    return (matched.length ? matched : jobs).slice(0, 4);
  }, [jobs, roadmap]);

  return (
    <div className="roadmap-builder roadmap-chat">
      <div className="roadmap-builder-hero">
        <p className="script-label">AI career coach</p>
        <h2>Chat your way to a Syncpedia roadmap</h2>
        <p>Match related tracks, set your level, then climb a visual ladder with courses and milestone certificates.</p>
      </div>

      <div className="roadmap-chat-layout">
        <div className="roadmap-chat-panel">
          <div className="roadmap-chat-thread" ref={threadRef} aria-live="polite">
            {messages.map((m) => (
              <div key={m.id} className={`roadmap-chat-bubble is-${m.role}`}>
                <p>{m.text}</p>
                {m.tracks?.length ? (
                  <div className="roadmap-track-chips">
                    {m.tracks.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className={`roadmap-track-chip${pendingTrackId === t.id ? " is-active" : ""}`}
                        onClick={() => onPickTrack(t.id)}
                        disabled={loading}
                      >
                        <strong>{t.title}</strong>
                        <span>{t.tagline}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
                {m.promptSelfLevel && (m.pendingTrackId || pendingTrackId) ? (
                  <div className="roadmap-self-level">
                    {SELF_LEVELS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        className="roadmap-self-chip"
                        disabled={loading}
                        onClick={() =>
                          onPickSelfLevel(s.id, m.pendingTrackId || pendingTrackId || "")
                        }
                      >
                        <strong>{s.label}</strong>
                        <span>{s.hint}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
            {loading ? (
              <div className="roadmap-chat-bubble is-assistant is-typing">
                <p>Thinking…</p>
              </div>
            ) : null}
          </div>

          <form
            className="roadmap-chat-composer"
            onSubmit={(e) => {
              e.preventDefault();
              void runMatch(draft);
              const url = new URL(window.location.href);
              url.searchParams.set("panel", "roadmap-panel");
              if (draft.trim()) url.searchParams.set("q", draft.trim());
              else url.searchParams.delete("q");
              history.replaceState(null, "", `${url.pathname}?${url.searchParams.toString()}`);
            }}
          >
            <input
              type="search"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="e.g. Full-stack developer, AI, data analyst…"
              aria-label="Describe your career goal"
              disabled={loading}
            />
            <button type="submit" className="button button-orange" disabled={loading || !draft.trim()}>
              Send
            </button>
          </form>

          <div className="roadmap-builder-chips">
            {ROADMAP_SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                className="future-roadmap-chip"
                disabled={loading}
                onClick={() => {
                  setDraft(s);
                  void runMatch(s);
                }}
              >
                {s}
              </button>
            ))}
          </div>
          {status ? <p className="roadmap-chat-status">{status}</p> : null}
        </div>

        {roadmap ? (
          <div className="roadmap-chat-side">
            <div className="roadmap-ladder-head">
              <p className="script-label">Skill ladder</p>
              <h3>{roadmap.title}</h3>
              <p>{roadmap.tagline}</p>
              {certificates.length ? (
                <ul className="roadmap-cert-list">
                  {certificates.map((c) => (
                    <li key={c.id}>
                      <span className="roadmap-cert-badge" aria-hidden="true">
                        ★
                      </span>
                      {c.title}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="roadmap-visual-track" aria-label="Visual career roadmap ladder">
              {roadmap.levels.map((level, idx) => {
                const accent =
                  idx % 4 === 0
                    ? "accent-orange"
                    : idx % 4 === 1
                      ? "accent-green"
                      : idx % 4 === 2
                        ? "accent-blue"
                        : "accent-brown";
                const levelCourses = level.courseSlugs
                  .map(courseBySlug)
                  .filter((c): c is NonNullable<typeof c> => Boolean(c));

                return (
                  <article key={level.id} className={`roadmap-visual-step ${accent}`}>
                    <div className="roadmap-visual-marker">
                      <span className="roadmap-nav-pin" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                          <path
                            d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                          <circle cx="12" cy="10" r="2.5" fill="currentColor" />
                        </svg>
                      </span>
                      <span className="roadmap-step-num">{level.title}</span>
                      {idx < roadmap.levels.length - 1 ? (
                        <span className="roadmap-dotted-connector" aria-hidden="true" />
                      ) : null}
                    </div>
                    <div className="roadmap-visual-body">
                      <h3>{level.title}</h3>
                      <p>{level.description}</p>

                      <div className="roadmap-desig-rail" aria-label="Designations">
                        {(level.designations?.length
                          ? level.designations
                          : [{ title: level.jobTitles[0] || level.title, packageInr: level.packageInr }]
                        ).map((d) => (
                          <article key={`${level.id}-${d.title}`} className="roadmap-desig-card">
                            <strong>{d.title}</strong>
                            <span>{d.packageInr}</span>
                            {d.years ? <em>{d.years}</em> : null}
                          </article>
                        ))}
                      </div>

                      <div className="roadmap-section-block">
                        <h4>Learn</h4>
                        <ul className="roadmap-task-list">
                          {level.tasks.map((task) => {
                            const key = `${level.id}:${task.id}`;
                            const checked = doneSet.has(key);
                            return (
                              <li key={task.id} className={task.skipped ? "is-skipped" : ""}>
                                <label>
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    disabled={Boolean(task.skipped)}
                                    onChange={(e) => void toggleTask(level.id, task.id, e.target.checked)}
                                  />
                                  <span>
                                    {task.title}
                                    {task.skipped ? (
                                      <em className="roadmap-task-note"> · optional (course owned)</em>
                                    ) : null}
                                  </span>
                                </label>
                              </li>
                            );
                          })}
                        </ul>
                        {level.skills.length ? (
                          <p className="roadmap-skills">
                            Skills: {level.skills.join(" · ")}
                          </p>
                        ) : null}
                        {levelCourses.length ? (
                          <div className="roadmap-course-rail">
                            {levelCourses.map((course) => {
                              const owned = ownedSlugs.includes(course.slug.toLowerCase());
                              return (
                                <article key={course.slug} className={`roadmap-course-card ${course.accent}`}>
                                  <Image src={course.photo} alt="" width={160} height={110} />
                                  <div>
                                    <span className="tag green">{owned ? "Owned" : course.field}</span>
                                    <h4>{course.title}</h4>
                                    <p>{course.blurb}</p>
                                    <div className="roadmap-course-actions">
                                      <Link href={`/courses/${course.slug}`}>Details</Link>
                                      {hasCurriculumPdf(course.slug) ? (
                                        <OpenCurriculumButton
                                          slug={course.slug}
                                          title={course.title}
                                          label="View Curriculum"
                                        />
                                      ) : null}
                                      {!owned ? (
                                        <BuyCourseButton slug={course.slug} title={course.title} />
                                      ) : null}
                                    </div>
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>

                      {level.videos?.length ? (
                        <div className="roadmap-watch-block">
                          <h4>Watch</h4>
                          <div className="roadmap-video-rail">
                            {level.videos.map((vid) => (
                              <a
                                key={vid.id}
                                className="roadmap-video-card"
                                href={`https://www.youtube.com/watch?v=${vid.youtubeId}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={`https://i.ytimg.com/vi/${vid.youtubeId}/hqdefault.jpg`}
                                  alt=""
                                  width={240}
                                  height={135}
                                />
                                <div>
                                  <strong>{vid.title}</strong>
                                  {vid.minutes ? <span>~{vid.minutes} min</span> : null}
                                </div>
                              </a>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      <LevelMockPanel
                        trackId={roadmap.trackId}
                        levelId={level.id}
                        preview={level.mockTest}
                      />
                    </div>
                  </article>
                );
              })}
            </div>

            {relatedJobs.length ? (
              <div className="roadmap-jobs-rail">
                <h4>Roles to aim for</h4>
                <ul>
                  {relatedJobs.map((job) => (
                    <li key={job.id}>
                      <strong>{job.title}</strong>
                      <span>{job.pay}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
