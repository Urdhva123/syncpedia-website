(() => {
  const SITE_ORIGIN = location.hostname.includes("students.")
    ? "https://www.syncpedia.in"
    : "";
  const session = window.SyncpediaAuth!.requireAuth("login.html");

  if (!session) return;

  document.getElementById("dash-user-name")!.textContent = session.name || "Learner";
  document.getElementById("dash-user-email")!.textContent = session.email;

  document.getElementById("dash-logout")?.addEventListener("click", () => {
    window.SyncpediaAuth!.clear();
    location.href = SITE_ORIGIN ? `${SITE_ORIGIN}/` : "/";
  });

  const sidebar = document.getElementById("dash-sidebar");
  document.getElementById("dash-menu")?.addEventListener("click", () => {
    sidebar!.classList.toggle("is-open");
  });

  const titles = {
    "courses-panel": ["Your student playbook", "Browse Syncpedia courses in one place"],
    "jobs-panel": ["Apply for Syncpedia jobs", "BDA · Internships · HR · Madhapur office"],
    "apps-panel": ["My Applications", "Track every role you applied for"]
  };

  const showPanel = (id: string) => {
    document.querySelectorAll(".dash-panel").forEach((el) => el.classList.toggle("is-active", el.id === id));
    document.querySelectorAll(".dash-nav-item[data-panel]").forEach((el) => {
      el.classList.toggle("is-active", (el as HTMLElement).dataset.panel === id);
    });
    const meta = titles[id] || titles["courses-panel"];
    document.getElementById("dash-title")!.textContent = meta[0];
    document.getElementById("dash-sub")!.textContent = meta[1];
    sidebar!.classList.remove("is-open");
    history.replaceState(null, "", `#${id}`);
    if (id === "apps-panel") renderApps();
  };

  document.querySelectorAll("[data-panel]").forEach((el) => {
    el.addEventListener("click", () => showPanel((el as HTMLElement).dataset.panel || ""));
  });

  if (location.hash === "#jobs-panel" || location.hash === "#apps-panel") {
    showPanel(location.hash.slice(1));
  }

  const courses = window.SYNCPEDIA_COURSES || [];
  const grid = document.getElementById("dash-courses");
  const count = document.getElementById("course-count");

  const renderCourses = (list: any[]) => {
    count!.textContent = `${list.length} courses`;
    grid!.innerHTML = list.map((course) => `
      <article class="dash-course-card">
        <img src="${course.photo}" alt="">
        <div>
          <p class="dash-course-meta">${course.level || "All levels"} · ${course.duration || ""}</p>
          <h3>${course.title}</h3>
          <p>${course.blurb || ""}</p>
          <div class="dash-course-actions">
            <strong>${course.price || "₹16,000/-"}</strong>
            <a href="${SITE_ORIGIN ? `${SITE_ORIGIN}/` : ""}course-details.html?c=${encodeURIComponent(course.slug)}">View</a>
            <button type="button" class="button button-orange" data-buy-course="${course.slug}" data-buy-title="${course.title}">Buy now</button>
          </div>
        </div>
      </article>
    `).join("");
  };

  renderCourses(courses);
  document.getElementById("course-search")?.addEventListener("input", (event) => {
    const q = (event.target as HTMLInputElement).value.toLowerCase().trim();
    renderCourses(courses.filter((c) => `${c.title} ${c.blurb}`.toLowerCase().includes(q)));
  });

  const jobs = window.SYNCPEDIA_JOBS || [];
  const jobsGrid = document.getElementById("dash-jobs");
  jobsGrid!.innerHTML = jobs.map((job) => `
    <article class="dash-job-card accent-${job.accent}">
      <div class="dash-job-top">
        <span class="dash-job-badge">${job.badge}</span>
        <span>${job.openings} openings</span>
      </div>
      <h3>${job.title}</h3>
      <p class="dash-job-type">${job.type} · ${job.location}</p>
      <ul>
        <li><strong>Pay:</strong> ${job.pay}</li>
        <li><strong>Incentives:</strong> ${job.incentives}</li>
        <li><strong>Duration:</strong> ${job.duration}</li>
      </ul>
      <p>${job.highlights[0]}</p>
      <a class="button button-orange" href="job-apply.html?job=${encodeURIComponent(job.id)}">Apply now</a>
    </article>
  `).join("");

  // Load dashboard jobs from API when available
  (async () => {
    try {
      const API = window.SYNCPEDIA_TRACKING?.appsApi || "http://localhost:8790";
      const res = await fetch(`${API}/api/jobs`);
      if (!res.ok) return;
      const data = await res.json();
      if (!Array.isArray(data.jobs) || !data.jobs.length) return;
      jobsGrid!.innerHTML = data.jobs.map((job) => `
        <article class="dash-job-card accent-${job.accent || "orange"}">
          <div class="dash-job-top">
            <span class="dash-job-badge">${job.badge || "Open"}</span>
            <span>${job.openings || 1} openings</span>
          </div>
          <h3>${job.title}</h3>
          <p class="dash-job-type">${job.type || ""} · ${job.location || "Syncpedia"}</p>
          <ul>
            <li><strong>Pay:</strong> ${job.pay || "-"}</li>
            <li><strong>Incentives:</strong> ${job.incentives || "-"}</li>
            <li><strong>Duration:</strong> ${job.duration || "-"}</li>
          </ul>
          <p>${(job.highlights && job.highlights[0]) || job.about || ""}</p>
          <a class="button button-orange" href="job-apply.html?job=${encodeURIComponent(job.id)}">Apply now</a>
        </article>
      `).join("");
    } catch (_) {}
  })();

  function renderApps() {
    const apps = JSON.parse(localStorage.getItem("syncpedia_my_applications") || "[]")
      .filter((a: any) => a.email === session!.email);
    const empty = document.getElementById("apps-empty");
    const list = document.getElementById("dash-apps");
    if (!apps.length) {
      empty!.hidden = false;
      list!.hidden = true;
      return;
    }
    empty!.hidden = true;
    list!.hidden = false;
    list!.innerHTML = apps.map((app: any) => `
      <article class="dash-app-row">
        <div>
          <strong>${app.jobTitle}</strong>
          <p>${app.fullName} · ${app.phone}</p>
        </div>
        <span class="dash-app-status">${app.status || "Submitted"}</span>
        <time>${new Date(app.createdAt).toLocaleDateString()}</time>
      </article>
    `).join("");
  }
})();
