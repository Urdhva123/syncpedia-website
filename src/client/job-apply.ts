(() => {
  const session = window.SyncpediaAuth!.requireAuth("login.html");
  if (!session) return;

  const params = new URLSearchParams(location.search);
  const jobId = params.get("job");
  const job = (window.SYNCPEDIA_JOBS || []).find((j) => j.id === jobId);
  if (!job) {
    location.href = "dashboard.html#jobs-panel";
    return;
  }

  (document.getElementById("job-id") as HTMLInputElement).value = job.id;
  document.getElementById("job-title")!.textContent = job.title;
  document.getElementById("job-about")!.textContent = job.about;
  document.getElementById("job-chips")!.innerHTML = `
    <span>${job.type}</span>
    <span>${job.openings} openings</span>
    <span>${job.pay}</span>
    <span>${job.duration}</span>
  `;
  document.getElementById("job-highlights")!.innerHTML = job.highlights.map((h) => `<li>${h}</li>`).join("");

  const form = document.getElementById("job-apply-form") as HTMLFormElement;
  (form as any).fullName.value = session.name || "";
  (form as any).email.value = session.email || "";
  (form as any).phone.value = session.phone || "";

  const showStep = (n: number) => {
    form.querySelectorAll(".apply-step").forEach((step) => {
      step.classList.toggle("is-active", Number((step as HTMLElement).dataset.step) === n);
    });
    document.querySelectorAll("[data-step-dot]").forEach((dot) => {
      const v = Number((dot as HTMLElement).dataset.stepDot);
      dot.classList.toggle("is-active", v === n);
      dot.classList.toggle("is-done", v < n);
    });
  };

  form.querySelectorAll<HTMLElement>(".apply-next").forEach((btn) => {
    btn.addEventListener("click", () => {
      const step = btn.closest(".apply-step")!;
      const fields = [...step.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea")].filter((el) => el.name !== "honeypot");
      for (const field of fields) {
        if (!field.checkValidity()) {
          field.reportValidity();
          return;
        }
      }
      showStep(Number(btn.dataset.next));
    });
  });

  form.querySelectorAll<HTMLElement>(".apply-prev").forEach((btn) => {
    btn.addEventListener("click", () => showStep(Number(btn.dataset.prev)));
  });

  const status = document.getElementById("apply-status");
  const API = window.SYNCPEDIA_APPS_API || window.SYNCPEDIA_TRACKING?.appsApi || "http://localhost:8790";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    if ((form as any).honeypot.value) return;

    const data = Object.fromEntries(new FormData(form).entries());
    delete data.honeypot;
    const payload = {
      ...data,
      jobId: job.id,
      jobTitle: job.title,
      applicantToken: session.token,
      sessionEmail: session.email,
      relocate: Boolean((form as any).relocate.checked),
      consent: Boolean((form as any).consent.checked),
      userAgent: navigator.userAgent,
      createdAt: new Date().toISOString()
    };

    const submitBtn = document.getElementById("apply-submit") as HTMLButtonElement;
    submitBtn.disabled = true;
    status!.textContent = "Submitting securely…";

    let saved = false;
    try {
      let turnstileToken: string | null = null;
      try {
        turnstileToken = (await window.SyncpediaTurnstile?.getToken?.("job_apply")) ?? null;
      } catch (tsErr) {
        window.SyncSafe?.logTech?.("job apply turnstile", tsErr);
        throw new Error("Something went wrong. Please try again shortly.");
      }
      const body = turnstileToken ? { ...payload, turnstileToken } : payload;
      const res = await fetch(`${API}/api/applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Applicant-Token": session.token
        },
        body: JSON.stringify(body)
      });
      if (res.ok) saved = true;
      else {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Server rejected application");
      }
    } catch (err) {
      // Secure local fallback if API is offline  -  still stores only on this device for applicant view
      const local = JSON.parse(localStorage.getItem("syncpedia_my_applications") || "[]");
      local.unshift({
        ...payload,
        status: "Submitted (local)",
        id: `local_${Date.now()}`
      });
      localStorage.setItem("syncpedia_my_applications", JSON.stringify(local.slice(0, 50)));
      window.SyncSafe?.logTech?.("job apply", err);
      status!.textContent = "Application saved on this device. We will sync it when you are back online.";
      window.SyncpediaTrack?.("generate_lead", { lead_type: "job_apply", job_id: job.id });
      submitBtn.disabled = false;
      setTimeout(() => { location.href = "dashboard.html#apps-panel"; }, 1200);
      return;
    }

    if (saved) {
      const local = JSON.parse(localStorage.getItem("syncpedia_my_applications") || "[]");
      local.unshift({ ...payload, status: "Submitted", id: `app_${Date.now()}` });
      localStorage.setItem("syncpedia_my_applications", JSON.stringify(local.slice(0, 50)));
      status!.textContent = "Application submitted. Syncpedia HR will contact you.";
      window.SyncpediaTrack?.("generate_lead", { lead_type: "job_apply", job_id: job.id });
      setTimeout(() => { location.href = "dashboard.html#apps-panel"; }, 900);
    }
  });
})();
