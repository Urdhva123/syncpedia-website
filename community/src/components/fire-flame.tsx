import { useId } from "react";

/** Cult.fit streak fire — plump tongues, live flicker, blue. */
export function FireFlame({
  className = "h-8 w-7",
  flicker = true,
}: {
  className?: string;
  strokeWidth?: number;
  flicker?: boolean;
}) {
  const raw = useId().replace(/:/g, "");
  const g = `cf-${raw}`;

  return (
    <span className={`cult-fire ${flicker ? "is-live" : ""} ${className}`.trim()} aria-hidden>
      <svg className="cult-fire-svg" viewBox="0 0 48 64" fill="none">
        <defs>
          <linearGradient id={`${g}-outer`} x1="0.32" y1="1" x2="0.68" y2="0">
            <stop offset="0%" stopColor="#1e3a8a" />
            <stop offset="38%" stopColor="#1d4ed8" />
            <stop offset="72%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#e0f2fe" />
          </linearGradient>
          <radialGradient id={`${g}-body`} cx="44%" cy="78%" r="62%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="22%" stopColor="#e0f2fe" />
            <stop offset="48%" stopColor="#7dd3fc" />
            <stop offset="74%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </radialGradient>
          <radialGradient id={`${g}-core`} cx="42%" cy="58%" r="52%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="42%" stopColor="#f0f9ff" />
            <stop offset="78%" stopColor="#7dd3fc" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>
          <filter id={`${g}-glow`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="1.4" />
          </filter>
        </defs>

        <ellipse className="cult-fire-glow" cx="24" cy="50" rx="15" ry="11" fill="#38bdf8" opacity="0.42" filter={`url(#${g}-glow)`} />

        <g className="cult-fire-t2">
          <path
            fill={`url(#${g}-outer)`}
            opacity="0.88"
            d="M21 58C9 54 5 38 12 26C16 18 15 11 9 4C20 11 25 20 23 34C22 44 22 54 21 58Z"
          />
        </g>
        <g className="cult-fire-t3">
          <path
            fill={`url(#${g}-outer)`}
            opacity="0.84"
            d="M27 57C39 53 43 37 36 25C32 17 33 10 39 3C28 10 23 20 25 34C26 44 26 53 27 57Z"
          />
        </g>
        <g className="cult-fire-t1">
          <path
            fill={`url(#${g}-body)`}
            d="M24 61C12 59 8 45 12 32C15 22 17 14 21 7C23 3 23.4 1.2 24 1C24.6 1.2 25.2 3.4 27 8C31 18 36 26 37 38C38 50 33 60 24 61Z"
          />
          <path
            fill="#ffffff"
            opacity="0.38"
            d="M20.2 48C18.4 40 19 30 21.2 21C22.4 28 22.6 38 21.6 46C21 48.4 20.5 48.6 20.2 48Z"
          />
        </g>
        <g className="cult-fire-t4">
          <path
            fill={`url(#${g}-core)`}
            d="M24 51C17 49 16 40 18.5 33C20 27 21.2 22 24 17C26.8 22 28 27 29.5 33C32 40 31 49 24 51Z"
          />
        </g>
      </svg>
      <span className="cult-fire-spark cult-fire-s1" />
      <span className="cult-fire-spark cult-fire-s2" />
    </span>
  );
}

/** Flame in a ring, progress arc + tip. */
export function GasFlameMeter({
  pct,
  complete = false,
}: {
  pct: number;
  complete?: boolean;
}) {
  const fill = Math.max(0, Math.min(100, pct));
  const r = 20;
  const c = 2 * Math.PI * r;
  const theta = (fill / 100) * Math.PI * 2;
  const tipX = 24 + r * Math.cos(theta);
  const tipY = 24 + r * Math.sin(theta);
  const arc = complete ? "#3d9b8f" : "#22d3ee";

  return (
    <div className="gas-flame-meter">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 48 48" aria-hidden>
        <g transform="rotate(-90 24 24)">
          <circle cx="24" cy="24" r={r} fill="none" stroke="#d7e2ee" strokeWidth="2.4" />
          <circle
            cx="24"
            cy="24"
            r={r}
            fill="none"
            stroke={arc}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeDasharray={`${(fill / 100) * c} ${c}`}
          />
          {fill > 0 ? <circle cx={tipX} cy={tipY} r="2.35" fill={arc} /> : null}
        </g>
      </svg>
      <FireFlame className="relative z-[1] h-[30px] w-[22px]" />
    </div>
  );
}
