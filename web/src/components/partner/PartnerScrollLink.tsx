"use client";

type Props = {
  href: string;
  className?: string;
  children: React.ReactNode;
};

/** In-page jump without leaving #hash in the address bar. */
export function PartnerScrollLink({ href, className, children }: Props) {
  function onClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!href.startsWith("#")) return;
    e.preventDefault();
    const id = href.slice(1);
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    // Keep URL clean (no #section)
    if (typeof window !== "undefined" && window.history?.replaceState) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  return (
    <a href={href} className={className} onClick={onClick}>
      {children}
    </a>
  );
}
