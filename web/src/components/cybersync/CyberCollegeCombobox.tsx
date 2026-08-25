"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { csFetch } from "@/lib/cybersync/client";

export type CyberCollege = { id: string; name: string; city: string; state: string; slug: string };

type Props = {
  collegeId: string;
  selected: CyberCollege | null;
  onSelect: (college: CyberCollege) => void;
  onClearSelection: () => void;
  onRequestAddNew?: () => void;
  statusId?: string;
};

export function CyberCollegeCombobox({
  collegeId,
  selected,
  onSelect,
  onClearSelection,
  onRequestAddNew,
  statusId,
}: Props) {
  const listId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(true);
  const [colleges, setColleges] = useState<CyberCollege[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void (async () => {
        setBusy(true);
        try {
          const data = await csFetch<{ colleges: CyberCollege[] }>(
            `/api/cybersync/colleges?q=${encodeURIComponent(q)}`,
          );
          setColleges(data.colleges.slice(0, 250));
        } catch {
          setColleges([]);
        } finally {
          setBusy(false);
        }
      })();
    }, q ? 180 : 0);
    return () => window.clearTimeout(t);
  }, [q]);

  const options = useMemo(() => {
    const map = new Map<string, CyberCollege>();
    for (const c of colleges) map.set(c.id, c);
    if (selected) map.set(selected.id, selected);
    return Array.from(map.values());
  }, [colleges, selected]);

  useEffect(() => {
    setActiveIdx(0);
  }, [options.length, q]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const displayValue =
    open || !selected
      ? q
      : `${selected.name}${selected.city ? ` · ${selected.city}` : ""}`;

  function pick(c: CyberCollege) {
    onSelect(c);
    setQ("");
    setOpen(false);
  }

  function chooseAddNew() {
    onClearSelection();
    onRequestAddNew?.();
    setQ("");
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
      setOpen(true);
      return;
    }
    if (!open) return;
    const total = options.length + 1; // + add new
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % total);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + total) % total);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIdx >= options.length) chooseAddNew();
      else if (options[activeIdx]) pick(options[activeIdx]!);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const statusText = busy
    ? "Loading colleges…"
    : options.length
      ? `${options.length} match${options.length === 1 ? "" : "es"}${q ? ` for “${q}”` : ""}. Type to filter, then pick.`
      : "No match — try fewer letters, or choose Add new college.";

  return (
    <div className="cs-combo full" ref={wrapRef}>
      <label className="cs-combo-label" htmlFor={`${listId}-input`}>
        <span>
          College
          <span className="cs-req" aria-hidden="true">
            *
          </span>
        </span>
        <div className="cs-combo-field">
          <input
            id={`${listId}-input`}
            role="combobox"
            aria-expanded={open}
            aria-controls={`${listId}-list`}
            aria-autocomplete="list"
            aria-describedby={statusId}
            autoComplete="off"
            placeholder="Search & select college…"
            value={displayValue}
            onFocus={() => {
              setOpen(true);
              if (selected) setQ("");
            }}
            onChange={(e) => {
              const next = e.target.value;
              setQ(next);
              setOpen(true);
              if (selected) onClearSelection();
            }}
            onKeyDown={onKeyDown}
          />
          <button
            type="button"
            className="cs-combo-toggle"
            aria-label={open ? "Close college list" : "Open college list"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "▴" : "▾"}
          </button>
          {open ? (
            <ul id={`${listId}-list`} className="cs-combo-list" role="listbox">
              {busy ? <li className="cs-combo-empty">Loading…</li> : null}
              {!busy &&
                options.map((c, i) => {
                  const on = collegeId === c.id || activeIdx === i;
                  return (
                    <li key={c.id} role="option" aria-selected={collegeId === c.id}>
                      <button
                        type="button"
                        className={`cs-combo-option${on ? " is-active" : ""}`}
                        onMouseEnter={() => setActiveIdx(i)}
                        onClick={() => pick(c)}
                      >
                        <strong>{c.name}</strong>
                        <em>
                          {c.city}
                          {c.state ? ` · ${c.state}` : ""}
                        </em>
                      </button>
                    </li>
                  );
                })}
              <li role="option" aria-selected={!collegeId}>
                <button
                  type="button"
                  className={`cs-combo-option is-add${activeIdx >= options.length ? " is-active" : ""}`}
                  onMouseEnter={() => setActiveIdx(options.length)}
                  onClick={chooseAddNew}
                >
                  <strong>Add new college</strong>
                  <em>Not in the list — enter details below</em>
                </button>
              </li>
            </ul>
          ) : null}
        </div>
      </label>

      <p id={statusId} className="cs-sub cs-combo-status">
        {statusText}
      </p>

      {selected && collegeId ? (
        <p className="cs-sub cs-combo-picked">
          Selected: {selected.name} · {selected.city}
        </p>
      ) : null}
    </div>
  );
}
