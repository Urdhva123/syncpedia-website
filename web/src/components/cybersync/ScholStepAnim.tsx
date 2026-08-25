export type ScholAnimKind =
  | "exam"
  | "leaderboard"
  | "locked-top3"
  | "result-100"
  | "ranks-456"
  | "locked-456"
  | "result-50";

export function ScholStepAnim({ kind, label }: { kind: ScholAnimKind; label: string }) {
  return (
    <div className={`cs-schol-anim is-${kind}`} role="img" aria-label={label}>
      <div className="cs-schol-anim-stage" aria-hidden="true">
        {kind === "exam" ? <ExamScene /> : null}
        {kind === "leaderboard" ? <LeaderboardScene /> : null}
        {kind === "locked-top3" ? <LockedScene variant="top3" /> : null}
        {kind === "result-100" ? <ResultScene variant="full" /> : null}
        {kind === "ranks-456" ? <RanksScene /> : null}
        {kind === "locked-456" ? <LockedScene variant="mid" /> : null}
        {kind === "result-50" ? <ResultScene variant="half" /> : null}
      </div>
    </div>
  );
}

function ExamScene() {
  return (
    <>
      <span className="cs-sa-orbit" />
      <span className="cs-sa-desk" />
      <span className="cs-sa-laptop">
        <i className="cs-sa-cursor" />
        <i className="cs-sa-line" />
        <i className="cs-sa-line is-2" />
        <i className="cs-sa-line is-3" />
      </span>
      <span className="cs-sa-paper">
        <i />
        <i />
        <i />
        <b className="cs-sa-pen" />
      </span>
      <span className="cs-sa-chip is-list" />
      <span className="cs-sa-chip is-grad" />
    </>
  );
}

function LeaderboardScene() {
  return (
    <>
      <span className="cs-sa-device">
        <span className="cs-sa-lb-head">LIVE</span>
        <span className="cs-sa-bars">
          <i className="is-a" />
          <i className="is-b" />
          <i className="is-c" />
        </span>
        <span className="cs-sa-ranks">
          <em>#1</em>
          <em>#2</em>
          <em>#3</em>
        </span>
      </span>
      <span className="cs-sa-pulse" />
    </>
  );
}

function LockedScene({ variant }: { variant: "top3" | "mid" }) {
  return (
    <>
      {variant === "mid" ? (
        <span className="cs-sa-podium is-mid">
          <i className="is-2">5</i>
          <i className="is-1">4</i>
          <i className="is-3">6</i>
        </span>
      ) : (
        <span className="cs-sa-podium is-top3">
          <i className="is-2">2</i>
          <i className="is-1">1</i>
          <i className="is-3">3</i>
        </span>
      )}
      <span className="cs-sa-lock" />
      <span className="cs-sa-lock-ring" />
    </>
  );
}

function RanksScene() {
  return (
    <>
      <span className="cs-sa-device is-compact">
        <span className="cs-sa-lb-head">RANKS</span>
        <span className="cs-sa-rank-list">
          <i>
            <b>4</b>
            <span />
          </i>
          <i>
            <b>5</b>
            <span />
          </i>
          <i>
            <b>6</b>
            <span />
          </i>
        </span>
      </span>
      <span className="cs-sa-aim" />
    </>
  );
}

function ResultScene({ variant }: { variant: "full" | "half" }) {
  return (
    <>
      <span className={`cs-sa-badge is-${variant}`}>{variant === "full" ? "100%" : "50%"}</span>
      <span className="cs-sa-spark is-1" />
      <span className="cs-sa-spark is-2" />
      <span className="cs-sa-spark is-3" />
      <span className="cs-sa-coin" />
    </>
  );
}
