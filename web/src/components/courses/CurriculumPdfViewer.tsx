"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Props = {
  slug: string;
  title: string;
  /** compact = embedded section; modal = full-screen overlay */
  mode?: "embedded" | "modal";
  onClose?: () => void;
};

/**
 * In-page curriculum viewer: renders PDF pages to canvas (no browser PDF chrome).
 * Blocks right-click, drag, print shortcut, and save shortcut. No download button.
 */
export function CurriculumPdfViewer({ slug, title, mode = "embedded", onClose }: Props) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [pages, setPages] = useState<string[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [pageLabel, setPageLabel] = useState("");

  const paint = useCallback(async () => {
    setStatus("loading");
    setPages([]);
    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

      const res = await fetch(`/curriculum-pdf/${encodeURIComponent(slug)}`, {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) throw new Error("unavailable");
      const data = new Uint8Array(await res.arrayBuffer());
      const doc = await pdfjs.getDocument({ data, disableAutoFetch: true, disableStream: true }).promise;
      setPageLabel(`${doc.numPages} pages · view only`);

      const rendered: string[] = [];
      for (let i = 1; i <= doc.numPages; i += 1) {
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { alpha: false });
        if (!ctx) continue;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
        rendered.push(canvas.toDataURL("image/png"));
      }
      setPages(rendered);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [slug]);

  useEffect(() => {
    void paint();
  }, [paint]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    const blockContext = (e: Event) => e.preventDefault();
    const blockDrag = (e: DragEvent) => e.preventDefault();
    const blockKeys = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && ["s", "p", "u", "c"].includes(key)) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (key === "printscreen") {
        e.preventDefault();
      }
      if (key === "escape" && mode === "modal" && onClose) onClose();
    };
    const blockCopy = (e: ClipboardEvent) => e.preventDefault();

    el.addEventListener("contextmenu", blockContext);
    el.addEventListener("dragstart", blockDrag);
    document.addEventListener("keydown", blockKeys, true);
    document.addEventListener("copy", blockCopy, true);
    document.addEventListener("cut", blockCopy, true);

    return () => {
      el.removeEventListener("contextmenu", blockContext);
      el.removeEventListener("dragstart", blockDrag);
      document.removeEventListener("keydown", blockKeys, true);
      document.removeEventListener("copy", blockCopy, true);
      document.removeEventListener("cut", blockCopy, true);
    };
  }, [mode, onClose]);

  useEffect(() => {
    if (mode !== "modal") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mode]);

  const body = (
    <div
      ref={wrapRef}
      className={`curriculum-viewer${mode === "modal" ? " is-modal" : ""}`}
      onContextMenu={(e) => e.preventDefault()}
    >
      <header className="curriculum-viewer-bar">
        <div>
          <p className="script-label">Curriculum · view only</p>
          <h3>{title}</h3>
          {pageLabel ? <small>{pageLabel}</small> : null}
        </div>
        <div className="curriculum-viewer-actions">
          {mode === "modal" && onClose ? (
            <button type="button" className="button button-dark" onClick={onClose}>
              Close
            </button>
          ) : null}
        </div>
      </header>

      <div className="curriculum-viewer-stage" aria-live="polite">
        {status === "loading" ? <p className="curriculum-viewer-status">Opening curriculum…</p> : null}
        {status === "error" ? (
          <p className="curriculum-viewer-status">
            Curriculum could not be opened. Please try again shortly.
          </p>
        ) : null}
        {status === "ready"
          ? pages.map((src, i) => (
              <figure key={i} className="curriculum-page">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`Curriculum page ${i + 1}`}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                />
                <span className="curriculum-watermark" aria-hidden="true">
                  Syncpedia · View only
                </span>
                <figcaption>
                  Page {i + 1} of {pages.length}
                </figcaption>
              </figure>
            ))
          : null}
      </div>
      <p className="curriculum-viewer-note">
        Viewing only — download, print, and copy are disabled in this viewer.
      </p>
    </div>
  );

  if (mode === "modal") {
    return (
      <div className="curriculum-modal" role="dialog" aria-modal="true" aria-label={title}>
        <button type="button" className="curriculum-modal-scrim" aria-label="Close" onClick={onClose} />
        {body}
      </div>
    );
  }

  return body;
}

export function OpenCurriculumButton({
  slug,
  title,
  className = "button button-dark",
  label = "View full curriculum",
}: {
  slug: string;
  title: string;
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      {open ? (
        <CurriculumPdfViewer
          slug={slug}
          title={title}
          mode="modal"
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
