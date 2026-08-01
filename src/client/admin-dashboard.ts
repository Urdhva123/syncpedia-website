(() => {
  const API = localStorage.getItem("syncpedia_apps_api") || (
    /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "http://localhost:8790" : "https://api.syncpedia.in"
  );
  const token = sessionStorage.getItem("syncpedia_admin_token");
  if (!token) {
    location.href = "index.html";
    return;
  }

  document.getElementById("admin-email")!.textContent = sessionStorage.getItem("syncpedia_admin_email") || "Admin";
  document.getElementById("admin-logout")!.addEventListener("click", () => {
    sessionStorage.clear();
    location.href = "index.html";
  });

  let apps: any[] = [];

  const load = async () => {
    const res = await fetch(`${API}/api/admin/applications`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.status === 401) {
      sessionStorage.clear();
      location.href = "index.html";
      return;
    }
    const data = await res.json();
    apps = data.applications || [];
    render();
  };

  const render = () => {
    const q = (document.getElementById("admin-search") as HTMLInputElement).value.toLowerCase().trim();
    const status = (document.getElementById("admin-status-filter") as HTMLSelectElement).value;
    const filtered = apps.filter((a) => {
      const hay = `${a.fullName} ${a.email} ${a.phone} ${a.jobTitle} ${a.college}`.toLowerCase();
      if (q && !hay.includes(q)) return false;
      if (status && a.status !== status) return false;
      return true;
    });

    const counts = apps.reduce((acc, a) => {
      acc[a.status] = (acc[a.status] || 0) + 1;
      acc.total += 1;
      return acc;
    }, { total: 0 } as Record<string, number>);

    document.getElementById("admin-stats")!.innerHTML = `
      <div><strong>${counts.total}</strong><span>Total</span></div>
      <div><strong>${counts.New || 0}</strong><span>New</span></div>
      <div><strong>${counts.Shortlisted || 0}</strong><span>Shortlisted</span></div>
      <div><strong>${counts.Hired || 0}</strong><span>Hired</span></div>
    `;

    document.getElementById("admin-rows")!.innerHTML = filtered.map((a) => `
      <tr data-id="${a.id}">
        <td>
          <strong>${a.fullName}</strong>
          <small>${a.email}<br>${a.phone}</small>
        </td>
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
    `).join("") || `<tr><td colspan="6">No applications yet. Start apps API and collect applies from syncpedia.in.</td></tr>`;

    document.querySelectorAll<HTMLElement>(".admin-table tbody tr[data-id]").forEach((row) => {
      row.addEventListener("click", (event) => {
        if ((event.target as Element).tagName === "SELECT") return;
        openDetail(row.dataset.id || "");
      });
    });

    document.querySelectorAll<HTMLSelectElement>(".admin-status").forEach((sel) => {
      sel.addEventListener("change", async () => {
        await fetch(`${API}/api/admin/applications/${sel.dataset.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status: sel.value })
        });
        await load();
      });
    });
  };

  const openDetail = (id: string) => {
    const a = apps.find((x) => x.id === id);
    if (!a) return;
    const panel = document.getElementById("admin-detail")!;
    panel.hidden = false;
    document.getElementById("detail-body")!.innerHTML = `
      <p class="script-label">${a.status}</p>
      <h2>${a.fullName}</h2>
      <p>${a.jobTitle}</p>
      <dl class="admin-dl">
        <div><dt>Email</dt><dd>${a.email}</dd></div>
        <div><dt>Phone</dt><dd>${a.phone}</dd></div>
        <div><dt>City</dt><dd>${a.city}</dd></div>
        <div><dt>DOB / Gender</dt><dd>${a.dob} · ${a.gender}</dd></div>
        <div><dt>Education</dt><dd>${a.qualification} · ${a.college} · ${a.year || "-"}</dd></div>
        <div><dt>Availability</dt><dd>${a.availableFrom} · ${a.durationPref} · ${a.workMode}</dd></div>
        <div><dt>Emergency</dt><dd>${a.emergency}</dd></div>
        <div><dt>Portfolio</dt><dd>${a.portfolio || "-"}</dd></div>
        <div><dt>Motivation</dt><dd>${a.motivation}</dd></div>
        <div><dt>Experience</dt><dd>${a.experience || "-"}</dd></div>
      </dl>
    `;
  };

  document.getElementById("detail-close")!.addEventListener("click", () => {
    document.getElementById("admin-detail")!.hidden = true;
  });
  document.getElementById("admin-refresh")!.addEventListener("click", load);
  document.getElementById("admin-search")!.addEventListener("input", render);
  document.getElementById("admin-status-filter")!.addEventListener("change", render);

  load().catch((err) => {
    window.SyncSafe?.logTech?.("admin applications", err);
    document.getElementById("admin-rows")!.innerHTML =
      `<tr><td colspan="6">Could not load applications. Please refresh and try again.</td></tr>`;
  });
})();
