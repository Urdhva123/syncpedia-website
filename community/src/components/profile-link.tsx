import { Link } from "@tanstack/react-router";
import type { ReactNode, MouseEvent } from "react";

/** Opens a member profile (/u/:id). Stops bubbling so parent post links don't steal the tap. */
export function ProfileLink({
  uniqueId,
  className,
  children,
  "aria-label": ariaLabel,
}: {
  uniqueId: string;
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
}) {
  const id = uniqueId.trim();
  if (!id) return <span className={className}>{children}</span>;

  function stop(e: MouseEvent) {
    e.stopPropagation();
  }

  return (
    <Link
      to="/u/$id"
      params={{ id }}
      className={className}
      aria-label={ariaLabel ?? `Open ${id} profile`}
      onClick={stop}
    >
      {children}
    </Link>
  );
}
