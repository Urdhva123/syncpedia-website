/** Unique geometric mentor marks — no photos. */
export function MentorIcon({
  mentorId,
  className = "",
  size = 48,
}: {
  mentorId: string;
  className?: string;
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 48 48",
    className: `mentor-icon mentor-icon-${mentorId} ${className}`.trim(),
    "aria-hidden": true as const,
  };

  if (mentorId === "tejasree") {
    return (
      <svg {...common}>
        <rect width="48" height="48" rx="14" fill="#58a5ef" />
        <path
          d="M14 30V18l10 6 10-6v12"
          fill="none"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="16" r="2.2" fill="#fff" />
      </svg>
    );
  }

  if (mentorId === "akhil") {
    return (
      <svg {...common}>
        <rect width="48" height="48" rx="14" fill="#ff662a" />
        <path
          d="M24 12l3.2 6.6 7.3 1-5.3 5.1 1.3 7.3L24 28.4l-6.5 3.6 1.3-7.3-5.3-5.1 7.3-1L24 12z"
          fill="#fff"
        />
      </svg>
    );
  }

  // chandra (default) — QA / shield
  return (
    <svg {...common}>
      <rect width="48" height="48" rx="14" fill="#2ebb5e" />
      <path
        d="M24 12c6 3.2 10 3.6 10 3.6v8.4c0 7.2-4.4 11.8-10 14-5.6-2.2-10-6.8-10-14V15.6S18 15.2 24 12z"
        fill="none"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M20.5 24.2 23 26.7l5.5-5.8" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
