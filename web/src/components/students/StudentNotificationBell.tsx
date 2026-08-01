"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  listRoadmapNotifications,
  markRoadmapNotificationsRead,
  type StudentNotification,
} from "@/lib/roadmap-api";
import type { StudentSession } from "@/lib/session";

export function StudentNotificationBell({ session }: { session: StudentSession }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<StudentNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const data = await listRoadmapNotifications(session);
      setItems(data.notifications || []);
      setUnread(data.unread || 0);
    } catch (err) {
      console.error("[roadmap] notifications", err);
    }
  }, [session]);

  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 45000);
    return () => window.clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const onOpen = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      await load();
      if (unread > 0) {
        try {
          const data = await markRoadmapNotificationsRead(session);
          setItems(data.notifications || []);
          setUnread(data.unread || 0);
        } catch (err) {
          console.error("[roadmap] mark read", err);
        }
      }
    }
  };

  return (
    <div className="dash-notif" ref={wrapRef}>
      <button
        type="button"
        className="dash-notif-btn"
        aria-label={unread ? `${unread} unread notifications` : "Notifications"}
        aria-expanded={open}
        onClick={() => void onOpen()}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
          <path
            d="M12 22a2.2 2.2 0 0 0 2.2-2.2h-4.4A2.2 2.2 0 0 0 12 22Zm7-5.5V11a7 7 0 1 0-14 0v5.5L3 18v1h18v-1l-2-1.5Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
        {unread > 0 ? <span className="dash-notif-count">{unread > 9 ? "9+" : unread}</span> : null}
      </button>
      {open ? (
        <div className="dash-notif-panel" role="dialog" aria-label="Notifications">
          <div className="dash-notif-head">
            <strong>Updates</strong>
            <button type="button" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
          {items.length === 0 ? (
            <p className="dash-notif-empty">No updates yet. Start a roadmap to get tips here.</p>
          ) : (
            <ul className="dash-notif-list">
              {items.map((n) => (
                <li key={n.id} className={n.read ? "" : "is-unread"}>
                  {n.href ? (
                    <Link
                      href={n.href}
                      onClick={() => setOpen(false)}
                    >
                      <strong>{n.title}</strong>
                      {n.body ? <span>{n.body}</span> : null}
                    </Link>
                  ) : (
                    <div>
                      <strong>{n.title}</strong>
                      {n.body ? <span>{n.body}</span> : null}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
