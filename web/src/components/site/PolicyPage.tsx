import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";

function PolicyPage({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="section" style={{ paddingTop: 120, maxWidth: 820, margin: "0 auto" }}>
      <p className="script-label">Policies</p>
      <h1>{title}</h1>
      <p className="lead">{description}</p>
      <div style={{ marginTop: 28, lineHeight: 1.65 }}>{children}</div>
      <p style={{ marginTop: 40 }}>
        <Link className="button button-dark" href="/contact">
          Contact us
        </Link>
      </p>
    </main>
  );
}

export function makePolicyMetadata(title: string, description: string): Metadata {
  return { title, description };
}

export { PolicyPage };
