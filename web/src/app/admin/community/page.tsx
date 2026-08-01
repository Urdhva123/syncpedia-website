"use client";

import { SITE } from "@/lib/site";

/**
 * Community app admin (courses, events, gigs, quizzes, Hot feed)
 * under admin.syncpedia.in so operators have one dashboard host.
 */
export default function AdminCommunityPage() {
  const appAdmin = `${SITE.appUrl}/admin`;
  return (
    <div className="admin-community-desk">
      <header className="admin-community-desk__head">
        <div>
          <p className="script-label">Community app</p>
          <h1>Add · edit · post</h1>
          <p>
            Certifications, internships, events, gigs, quizzes, and Hot news — managed in the app
            console. App leads show surface <strong>app</strong> in the CRM.
          </p>
        </div>
        <a className="button button-orange" href={appAdmin} target="_blank" rel="noreferrer">
          Open full console
        </a>
      </header>
      <iframe
        className="admin-community-desk__frame"
        title="Syncpedia community admin"
        src={appAdmin}
        allow="clipboard-read; clipboard-write"
      />
    </div>
  );
}
