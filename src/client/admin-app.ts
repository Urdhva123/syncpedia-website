(() => {
  const API = localStorage.getItem("syncpedia_apps_api") || (
    /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "http://localhost:8790" : "https://api.syncpedia.in"
  );
  const token = sessionStorage.getItem("syncpedia_admin_token");
  if (!token) {
    location.href = "index.html";
    return;
  }

  const headers = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  });

  document.getElementById("admin-email")!.textContent = sessionStorage.getItem("syncpedia_admin_email") || "Admin";
  document.getElementById("admin-logout")!.addEventListener("click", () => {
    sessionStorage.clear();
    location.href = "index.html";
  });

  const titles: Record<string, [string, string]> = {
    leads: ["Leads inbox", "Filter by source · download Excel · full detail"],
    jobs: ["Jobs board", "Post Syncpedia openings · edit anytime"],
    reels: ["Reels wall", "Upload / edit Instagram reel cards (9:16)"],
    marketing: ["Marketing pulse", "Traffic hotspots · pages to improve"],
    applications: ["Job applications", "Pin-to-pin applications with status"]
  };

  let leads: any[] = [];
  let apps: any[] = [];
  let jobs: any[] = [];
  let reels: any[] = [];

  const showTab = (tab: string) => {
    document.querySelectorAll(".app-panel").forEach((p) => p.classList.toggle("is-active", p.id === `tab-${tab}`));
    document.querySelectorAll<HTMLElement>(".app-nav button").forEach((b) => b.classList.toggle("is-active", b.dataset.tab === tab));
    document.getElementById("app-title")!.textContent = titles[tab][0];
    document.getElementById("app-sub")!.textContent = titles[tab][1];
    document.getElementById("admin-export")!.hidden = tab !== "leads";
    history.replaceState(null, "", `#${tab}`);
  };

  document.querySelectorAll<HTMLElement>(".app-nav button").forEach((btn) => {
    btn.addEventListener("click", () => showTab(btn.dataset.tab || ""));
  });

  const openDetail = (html: string) => {
    document.getElementById("admin-detail")!.hidden = false;
    document.getElementById("detail-body")!.innerHTML = html;
  };
  document.getElementById("detail-close")!.addEventListener("click", () => {
    document.getElementById("admin-detail")!.hidden = true;
  });

  /* ---- Leads ---- */
  const renderLeads = () => {
    const q = (document.getElementById("lead-search") as HTMLInputElement).value.toLowerCase().trim();
    const type = (document.getElementById("lead-type") as HTMLSelectElement).value;
    const filtered = leads.filter((l) => {
      if (type && l.type !== type) return false;
      if (!q) return true;
      return `${l.name} ${l.email} ${l.phone} ${l.source} ${l.jobTitle} ${l.type}`.toLowerCase().includes(q);
    });

    const counts = leads.reduce((acc, l) => {
      acc[l.type] = (acc[l.type] || 0) + 1;
      acc.total += 1;
      return acc;
    }, { total: 0 } as Record<string, number>);

    document.getElementById("lead-stats")!.innerHTML = `
      <div><strong>${counts.total}</strong><span>Total leads</span></div>
      <div><strong>${counts.signup || 0}</strong><span>Signups</span></div>
      <div><strong>${counts.job_apply || 0}</strong><span>Job applies</span></div>
      <div><strong>${counts.login || 0}</strong><span>Logins</span></div>
    `;

    document.getElementById("lead-rows")!.innerHTML = filtered.map((l) => `
      <tr data-lead="${l.id}">
        <td><strong>${l.name || "-"}</strong><small>${l.email || "-"}<br>${l.phone || ""}</small></td>
        <td><span class="dash-app-status">${l.type}</span></td>
        <td>${l.source || "-"}</td>
        <td>${l.jobTitle || l.intent || l.course || "-"}</td>
        <td>${new Date(l.createdAt).toLocaleString()}</td>
      </tr>
    `).join("") || `<tr><td colspan="5">No leads yet. Start apps API and use the live site.</td></tr>`;

    document.querySelectorAll<HTMLElement>("[data-lead]").forEach((row) => {
      row.addEventListener("click", () => {
        const l = leads.find((x) => x.id === row.dataset.lead);
        if (!l) return;
        openDetail(`
          <p class="script-label">${l.type}</p>
          <h2>${l.name || "Lead"}</h2>
          <dl class="admin-dl">
            <div><dt>Email</dt><dd>${l.email || "-"}</dd></div>
            <div><dt>Phone</dt><dd>${l.phone || "-"}</dd></div>
            <div><dt>Source page</dt><dd>${l.source || "-"}</dd></div>
            <div><dt>Job</dt><dd>${l.jobTitle || "-"} (${l.jobId || "-"})</dd></div>
            <div><dt>Intent / course</dt><dd>${l.intent || "-"} / ${l.course || "-"}</dd></div>
            <div><dt>Referrer</dt><dd>${l.referrer || "-"}</dd></div>
            <div><dt>When</dt><dd>${new Date(l.createdAt).toLocaleString()}</dd></div>
            <div><dt>Raw details</dt><dd><pre style="white-space:pre-wrap;font-size:12px">${JSON.stringify(l.details || {}, null, 2)}</pre></dd></div>
          </dl>
        `);
      });
    });
  };

  /* ---- Applications (legacy detailed forms) ---- */
  const renderApps = () => {
    const q = (document.getElementById("admin-search") as HTMLInputElement).value.toLowerCase().trim();
    const status = (document.getElementById("admin-status-filter") as HTMLSelectElement).value;
    const filtered = apps.filter((a) => {
      const hay = `${a.fullName} ${a.email} ${a.phone} ${a.jobTitle} ${a.college}`.toLowerCase();
      if (q && !hay.includes(q)) return false;
      if (status && a.status !== status) return false;
      return true;
    });

    document.getElementById("admin-rows")!.innerHTML = filtered.map((a) => `
      <tr data-id="${a.id}">
        <td><strong>${a.fullName}</strong><small>${a.email}<br>${a.phone}</small></td>
        <td>${a.jobTitle}</td>
        <td>${a.qualification}<br><small>${a.college}</small></td>
        <td>${a.availableFrom}<br><small>${a.durationPref} · ${a.workMode}</small></td>
        <td>
          <select class="admin-status" data-id="${a.id}">
            ${["New","Reviewing","Shortlisted","Rejected","Hired"].map((s) =>
              `<option ${a.status === s ? "selected" : ""}>${s}</option>`
            ).join("")}
          </select>
        </td>
        <td>${new Date(a.createdAt).toLocaleString()}</td>
      </tr>
    `).join("") || `<tr><td colspan="6">No applications yet.</td></tr>`;

    document.querySelectorAll<HTMLElement>("#admin-rows tr[data-id]").forEach((row) => {
      row.addEventListener("click", (event) => {
        if ((event.target as Element).tagName === "SELECT") return;
        const a = apps.find((x) => x.id === row.dataset.id);
        if (!a) return;
        openDetail(`
          <p class="script-label">${a.status}</p>
          <h2>${a.fullName}</h2>
          <p>${a.jobTitle}</p>
          <dl class="admin-dl">
            <div><dt>Email</dt><dd>${a.email}</dd></div>
            <div><dt>Phone</dt><dd>${a.phone}</dd></div>
            <div><dt>City</dt><dd>${a.city}</dd></div>
            <div><dt>Education</dt><dd>${a.qualification} · ${a.college}</dd></div>
            <div><dt>Motivation</dt><dd>${a.motivation}</dd></div>
            <div><dt>Experience</dt><dd>${a.experience || "-"}</dd></div>
          </dl>
        `);
      });
    });

    document.querySelectorAll<HTMLSelectElement>(".admin-status").forEach((sel) => {
      sel.addEventListener("change", async () => {
        await fetch(`${API}/api/admin/applications/${sel.dataset.id}`, {
          method: "PATCH",
          headers: headers(),
          body: JSON.stringify({ status: sel.value })
        });
        await loadAll();
      });
    });
  };

  /* ---- Jobs ---- */
  const renderJobs = () => {
    document.getElementById("jobs-list")!.innerHTML = jobs.map((j) => `
      <article class="app-entity">
        <div>
          <strong>${j.title}</strong>
          <p>${j.type} · ${j.openings} openings · ${j.pay}</p>
          <small>${j.active === false ? "Inactive" : "Active"}</small>
        </div>
        <div class="app-entity-actions">
          <button type="button" data-toggle-job="${j.id}">${j.active === false ? "Activate" : "Deactivate"}</button>
          <button type="button" data-del-job="${j.id}">Delete</button>
        </div>
      </article>
    `).join("") || "<p>No jobs yet.</p>";

    document.querySelectorAll<HTMLElement>("[data-del-job]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Delete this job?")) return;
        await fetch(`${API}/api/admin/jobs/${encodeURIComponent(btn.dataset.delJob || "")}`, {
          method: "DELETE",
          headers: headers()
        });
        await loadAll();
      });
    });

    document.querySelectorAll<HTMLElement>("[data-toggle-job]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const job = jobs.find((j) => j.id === btn.dataset.toggleJob);
        if (!job) return;
        await fetch(`${API}/api/admin/jobs/${encodeURIComponent(job.id)}`, {
          method: "PUT",
          headers: headers(),
          body: JSON.stringify({ ...job, active: job.active === false })
        });
        await loadAll();
      });
    });
  };

  document.getElementById("job-form")!.addEventListener("submit", async (event) => {
    event.preventDefault();
    const fd = new FormData(event.target as HTMLFormElement);
    const payload: Record<string, any> = Object.fromEntries(fd.entries());
    payload.openings = Number(payload.openings || 1);
    payload.highlights = String(payload.highlights || "").split("\n").map((s) => s.trim()).filter(Boolean);
    const res = await fetch(`${API}/api/admin/jobs`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      window.SyncSafe?.logTech?.("save job", err);
      alert(window.SyncSafe?.friendly?.(err.error, window.SyncSafe?.SAFE?.save) || "Could not save. Please try again shortly.");
      return;
    }
    (event.target as HTMLFormElement).reset();
    await loadAll();
    showTab("jobs");
  });

  /* ---- Reels ---- */
  const renderReels = () => {
    document.getElementById("reels-list")!.innerHTML = reels.map((r) => `
      <article class="app-entity">
        <img src="../${r.thumbnail || "assets/syncpedia-logo.png"}" alt="" class="app-thumb">
        <div>
          <strong>${r.name}</strong>
          <p>${r.handle || ""}</p>
          <small>${r.url || "No Instagram URL yet"}</small>
        </div>
        <div class="app-entity-actions">
          <button type="button" data-edit-reel="${r.id}">Edit</button>
          <button type="button" data-del-reel="${r.id}">Delete</button>
        </div>
      </article>
    `).join("") || "<p>No reels yet.</p>";

    document.querySelectorAll<HTMLElement>("[data-edit-reel]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = reels.find((x) => x.id === btn.dataset.editReel);
        if (!r) return;
        const form = document.getElementById("reel-form") as any;
        form.id.value = r.id;
        form.name.value = r.name || "";
        form.handle.value = r.handle || "";
        form.url.value = r.url || "";
        form.thumbnail.value = r.thumbnail || "";
      });
    });

    document.querySelectorAll<HTMLElement>("[data-del-reel]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Delete this reel card?")) return;
        await fetch(`${API}/api/admin/reels/${btn.dataset.delReel}`, { method: "DELETE", headers: headers() });
        await loadAll();
      });
    });
  };

  document.getElementById("reel-reset")!.addEventListener("click", () => {
    const form = document.getElementById("reel-form") as any;
    form.reset();
    form.id.value = "";
  });

  document.getElementById("reel-form")!.addEventListener("submit", async (event) => {
    event.preventDefault();
    const fd = new FormData(event.target as HTMLFormElement);
    const payload: Record<string, any> = Object.fromEntries(fd.entries());
    const editing = payload.id;
    delete payload.id;
    const res = await fetch(editing ? `${API}/api/admin/reels/${editing}` : `${API}/api/admin/reels`, {
      method: editing ? "PUT" : "POST",
      headers: headers(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      window.SyncSafe?.logTech?.("save reel", err);
      alert(window.SyncSafe?.friendly?.(err.error, window.SyncSafe?.SAFE?.save) || "Could not save. Please try again shortly.");
      return;
    }
    (event.target as HTMLFormElement).reset();
    (event.target as any).id.value = "";
    await loadAll();
  });

  /* ---- Marketing ---- */
  const renderMarketing = async () => {
    const res = await fetch(`${API}/api/admin/marketing`, { headers: headers() });
    if (!res.ok) return;
    const data = await res.json();
    const s = data.summary || {};
    document.getElementById("mkt-stats")!.innerHTML = `
      <div><strong>${s.leads || 0}</strong><span>Leads</span></div>
      <div><strong>${s.applications || 0}</strong><span>Applications</span></div>
      <div><strong>${s.jobs || 0}</strong><span>Active jobs</span></div>
      <div><strong>${s.reels || 0}</strong><span>Reels</span></div>
    `;
    document.getElementById("mkt-top")!.innerHTML = (data.topPages || []).map((p: any) =>
      `<li><strong>${p.page}</strong> · ${p.views} views</li>`
    ).join("") || "<li>No pageview data yet</li>";
    document.getElementById("mkt-low")!.innerHTML = (data.lowPages || []).map((p: any) =>
      `<li><strong>${p.page}</strong> · only ${p.views} views</li>`
    ).join("") || "<li>Need more traffic data</li>";
    document.getElementById("mkt-tips")!.innerHTML = (data.tips || []).map((t: any) => `<li>${t}</li>`).join("");
  };

  const loadAll = async () => {
    const [leadsRes, appsRes, jobsRes, reelsRes] = await Promise.all([
      fetch(`${API}/api/admin/leads`, { headers: headers() }),
      fetch(`${API}/api/admin/applications`, { headers: headers() }),
      fetch(`${API}/api/admin/jobs`, { headers: headers() }),
      fetch(`${API}/api/admin/reels`, { headers: headers() })
    ]);
    if ([leadsRes, appsRes, jobsRes, reelsRes].some((r) => r.status === 401)) {
      sessionStorage.clear();
      location.href = "index.html";
      return;
    }
    leads = (await leadsRes.json()).leads || [];
    apps = (await appsRes.json()).applications || [];
    jobs = (await jobsRes.json()).jobs || [];
    reels = (await reelsRes.json()).reels || [];
    renderLeads();
    renderApps();
    renderJobs();
    renderReels();
    await renderMarketing();
  };

  document.getElementById("lead-search")!.addEventListener("input", renderLeads);
  document.getElementById("lead-type")!.addEventListener("change", renderLeads);
  document.getElementById("admin-search")!.addEventListener("input", renderApps);
  document.getElementById("admin-status-filter")!.addEventListener("change", renderApps);
  document.getElementById("admin-refresh")!.addEventListener("click", loadAll);

  document.getElementById("admin-export")!.addEventListener("click", async () => {
    const type = (document.getElementById("lead-type") as HTMLSelectElement).value;
    const url = `${API}/api/admin/leads/export${type ? `?type=${encodeURIComponent(type)}` : ""}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) {
      alert("Export failed");
      return;
    }
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `syncpedia-leads${type ? "-" + type : ""}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  const hash = location.hash.replace("#", "");
  if (titles[hash]) showTab(hash);
  else showTab("leads");

  loadAll().catch((err) => {
    window.SyncSafe?.logTech?.("admin loadAll", err);
    document.getElementById("lead-rows")!.innerHTML =
      `<tr><td colspan="5">Could not load data. Please refresh and try again.</td></tr>`;
  });
})();
