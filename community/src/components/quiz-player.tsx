import { useRef, useState } from "react";
import type { QuizAttemptAnswer, QuizQuestionPublic } from "@/lib/quiz.types";

type Props = {
  questions: QuizQuestionPublic[];
  onSubmit: (answers: Record<string, QuizAttemptAnswer>, durationSec: number) => void;
  submitting?: boolean;
  gaming?: boolean;
};

export function QuizPlayer({ questions, onSubmit, submitting, gaming = true }: Props) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, QuizAttemptAnswer>>({});
  const startedAt = useRef(Date.now());

  const q = questions[index];
  const total = questions.length;
  const progress = ((index + 1) / total) * 100;

  function setAnswer(val: QuizAttemptAnswer) {
    if (!q) return;
    setAnswers((prev) => ({ ...prev, [q.id]: val }));
  }

  function currentAnswer(): QuizAttemptAnswer | undefined {
    return q ? answers[q.id] : undefined;
  }

  function canNext() {
    const a = currentAnswer();
    if (q?.type === "multi") return Array.isArray(a) && a.length > 0;
    return a !== undefined && a !== null && a !== "";
  }

  function goNext() {
    if (index < total - 1) setIndex((i) => i + 1);
    else {
      const durationSec = Math.round((Date.now() - startedAt.current) / 1000);
      onSubmit(answers, durationSec);
    }
  }

  if (!q) return null;

  const progressBg = gaming ? "bg-[var(--arena-border)]" : "bg-surface";
  const progressFill = gaming ? "bg-[var(--arena-gold)]" : "bg-orange";
  const labelCls = gaming ? "text-[var(--arena-muted)]" : "text-ink-muted";
  const promptCls = gaming ? "text-[var(--arena-text)] font-bold" : "text-foreground font-medium";

  return (
    <div className="px-5 pb-32 pt-4">
      <div className={"mb-4 h-2 overflow-hidden rounded-full " + progressBg}>
        <div className={"h-full rounded-full transition-all " + progressFill} style={{ width: `${progress}%` }} />
      </div>
      <p className={"text-[11px] font-bold uppercase tracking-[0.16em] " + labelCls}>
        Question {index + 1} / {total}
      </p>
      <p className={"mt-3 text-[18px] leading-snug " + promptCls}>{q.prompt}</p>

      <div className="mt-5 space-y-2">
        {q.type === "true_false" ? (
          <>
            <ChoiceBtn gaming={gaming} active={currentAnswer() === true} onClick={() => setAnswer(true)} label="True" />
            <ChoiceBtn gaming={gaming} active={currentAnswer() === false} onClick={() => setAnswer(false)} label="False" />
          </>
        ) : q.type === "multi" ? (
          (q.options ?? []).map((opt, i) => {
            const selected = Array.isArray(currentAnswer()) && (currentAnswer() as number[]).includes(i);
            return (
              <ChoiceBtn
                key={i}
                gaming={gaming}
                active={selected}
                onClick={() => {
                  const cur = Array.isArray(currentAnswer()) ? [...(currentAnswer() as number[])] : [];
                  const next = cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i];
                  setAnswer(next);
                }}
                label={opt}
                multi
              />
            );
          })
        ) : (
          (q.options ?? []).map((opt, i) => (
            <ChoiceBtn key={i} gaming={gaming} active={currentAnswer() === i} onClick={() => setAnswer(i)} label={opt} />
          ))
        )}
      </div>

      <div className="mt-8 flex gap-3">
        {index > 0 ? (
          <button
            type="button"
            onClick={() => setIndex((i) => i - 1)}
            className={
              gaming
                ? "flex-1 rounded-full border border-[var(--arena-border)] py-3.5 text-[14px] font-semibold text-[var(--arena-text)]"
                : "flex-1 rounded-full border border-hairline py-3 text-[14px] font-medium"
            }
          >
            Back
          </button>
        ) : null}
        <button
          type="button"
          disabled={!canNext() || submitting}
          onClick={goNext}
          className={
            gaming
              ? "quiz-arena-btn-primary flex-[2] py-3.5 text-[14px] disabled:opacity-40"
              : "flex-[2] rounded-full bg-gradient-to-r from-[#4f63d8] via-[#5b6ceb] to-[#3d9b8f] py-3 text-[14px] font-semibold text-white disabled:opacity-40"
          }
        >
          {submitting ? "Submitting…" : index < total - 1 ? "Next →" : "Submit quiz"}
        </button>
      </div>
    </div>
  );
}

function ChoiceBtn({
  label,
  active,
  onClick,
  multi,
  gaming,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  multi?: boolean;
  gaming?: boolean;
}) {
  const cls = gaming
    ? active
      ? "border-[var(--arena-gold)]/70 bg-[var(--arena-gold)]/15 font-semibold text-[var(--arena-gold)]"
      : "border-[var(--arena-border)] bg-[var(--arena-card)] text-[var(--arena-text)]"
    : active
      ? "border-forest bg-forest/10 font-medium text-forest"
      : "border-hairline bg-background text-foreground active:bg-surface";

  const dot = gaming
    ? active
      ? " border-[var(--arena-gold)] bg-[var(--arena-gold)] text-[#111]"
      : " border-[var(--arena-border)]"
    : active
      ? " border-forest bg-forest text-white"
      : " border-hairline";

  return (
    <button
      type="button"
      onClick={onClick}
      className={"flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-[14px] transition " + cls}
    >
      <span
        className={
          "grid h-5 w-5 shrink-0 place-items-center border text-[10px] font-bold " +
          (multi ? "rounded-md" : "rounded-full") +
          dot
        }
      >
        {active ? "✓" : ""}
      </span>
      {label}
    </button>
  );
}
