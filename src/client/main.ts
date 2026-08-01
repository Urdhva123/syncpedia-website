const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav-pill");

menuButton?.addEventListener("click", () => {
  const open = nav!.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("menu-open", open);
});

nav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav!.classList.remove("open");
    document.body.classList.remove("menu-open");
    menuButton?.setAttribute("aria-expanded", "false");
  });
});

(() => {
  const items = [...document.querySelectorAll(".nav-item.has-menu")];
  if (!items.length) return;

  const hoverable = window.matchMedia("(hover: hover) and (min-width: 1021px)");
  let hoverTimer;

  const setOpen = (item, open) => {
    item.classList.toggle("is-open", open);
    item.querySelector(".nav-trigger")?.setAttribute("aria-expanded", String(open));
  };
  const closeAll = (except?: Element) => items.forEach((item) => item !== except && setOpen(item, false));

  items.forEach((item) => {
    const trigger = item.querySelector(".nav-trigger");

    trigger?.addEventListener("click", () => {
      const open = hoverable.matches ? true : !item.classList.contains("is-open");
      closeAll(item);
      setOpen(item, open);
    });

    item.addEventListener("mouseenter", () => {
      if (!hoverable.matches) return;
      clearTimeout(hoverTimer);
      closeAll(item);
      setOpen(item, true);
    });

    item.addEventListener("mouseleave", () => {
      if (!hoverable.matches) return;
      hoverTimer = setTimeout(() => setOpen(item, false), 140);
    });

    item.addEventListener("focusout", (event) => {
      if (!item.contains((event as FocusEvent).relatedTarget as Node | null)) setOpen(item, false);
    });

    item.querySelectorAll(".nav-menu-item, .nav-course-card").forEach((link) => {
      link.addEventListener("click", () => setOpen(item, false));
    });
  });

  document.addEventListener("click", (event) => {
    if (!(event.target as Element | null)?.closest(".nav-item.has-menu")) closeAll();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const open = items.find((item) => item.classList.contains("is-open"));
    if (!open) return;
    setOpen(open, false);
    open.querySelector<HTMLElement>(".nav-trigger")?.focus();
  });
})();

document.querySelectorAll<HTMLElement>(".slider-prev, .slider-next").forEach((button) => {
  button.addEventListener("click", () => {
    const slider = document.getElementById(button.dataset.slider || "");
    if (!slider) return;
    const card = slider.firstElementChild;
    const distance = (card?.getBoundingClientRect().width || 320) + 24;
    slider.scrollBy({
      left: button.classList.contains("slider-next") ? distance : -distance,
      behavior: "smooth",
    });
  });
});

(() => {
  const accordion = document.querySelector(".accordion");
  if (!accordion) return;

  const items = [...accordion.querySelectorAll(".accordion-item")];
  if (!items.length) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const HOLD = 3200;
  let index = Math.max(0, items.findIndex((item) => item.classList.contains("active")));
  let timer: ReturnType<typeof setTimeout> | null = null;
  let running = false;

  const open = (next) => {
    index = (next + items.length) % items.length;
    items.forEach((item, i) => item.classList.toggle("active", i === index));
  };

  const schedule = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      if (!running) return;
      open(index + 1);
      schedule();
    }, HOLD);
  };

  const play = () => {
    if (running || reduce) return;
    running = true;
    schedule();
  };

  const pause = () => {
    running = false;
    if (timer) clearTimeout(timer);
  };

  items.forEach((item, i) => {
    item.querySelector("button")?.addEventListener("click", () => {
      pause();
      open(i);
    });
  });

  accordion.addEventListener("mouseenter", pause);
  accordion.addEventListener("mouseleave", play);
  accordion.addEventListener("focusin", pause);

  open(index);

  if (reduce) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => (entry.isIntersecting ? play() : pause()));
    },
    { threshold: 0.35 }
  );
  observer.observe(accordion);
})();

const faqContent = {
  default: [
    {
      title: "How do I create my free Syncpedia account?",
      text: "Getting started is simple. Choose “Start Learning Free,” add your details, select your interests, and your personal learning dashboard will be ready immediately.",
    },
    {
      title: "Do I need technical skills to use the platform?",
      text: "Not at all. Syncpedia is designed to feel clear from the first click. If you can browse the web and play a video, you have everything you need to begin.",
    },
    {
      title: "Can I learn at my own pace?",
      text: "Yes. Most lessons are available on demand, so you can pause, revisit, and complete them around your schedule. Live sessions are clearly marked in advance.",
    },
    {
      title: "Are certificates awarded after completion?",
      text: "Yes. Complete every required lesson and project in a certificate pathway, and a verified digital certificate will be added to your profile automatically.",
    },
    {
      title: "What payment methods are supported?",
      text: "We support major credit and debit cards and popular digital payment methods. Available options are displayed securely at checkout for your region.",
    },
    {
      title: "How can I reach support?",
      text: "Our learner support team is available through the help center and at support@syncpedia.com. We aim to answer every message within one business day.",
    },
  ],
};

const answer = document.querySelector(".faq-answer");
document.querySelectorAll<HTMLElement>(".faq-question").forEach((button) => {
  button.addEventListener("click", () => {
    const index = Number(button.dataset.faq);
    document.querySelectorAll(".faq-question").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    if (!answer) return;

    const title = button.dataset.title || faqContent.default[index]?.title;
    const text = button.dataset.answer || faqContent.default[index]?.text;
    if (!title || !text) return;

    answer.animate([{ opacity: 0.2, transform: "translateY(8px)" }, { opacity: 1, transform: "translateY(0)" }], {
      duration: 260,
      easing: "ease-out",
    });
    answer.querySelector("h3")!.textContent = title;
    answer.querySelector("p")!.textContent = text;
  });
});

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 },
);

document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));

document.querySelectorAll<HTMLElement>(".card-slider, .testimonial-slider").forEach((slider) => {
  let down = false;
  let dragging = false;
  let startX = 0;
  let scrollLeft = 0;
  const DRAG_THRESHOLD = 8;

  slider.addEventListener("pointerdown", (event) => {
    // Let real links / buttons receive clicks without drag capture.
    if ((event.target as Element | null)?.closest("a, button")) return;
    down = true;
    dragging = false;
    startX = event.clientX;
    scrollLeft = slider.scrollLeft;
    slider.setPointerCapture(event.pointerId);
  });
  slider.addEventListener("pointermove", (event) => {
    if (!down) return;
    const delta = event.clientX - startX;
    if (Math.abs(delta) > DRAG_THRESHOLD) dragging = true;
    if (!dragging) return;
    slider.scrollLeft = scrollLeft - delta;
  });
  slider.addEventListener("pointerup", () => {
    down = false;
    dragging = false;
  });
  slider.addEventListener("pointercancel", () => {
    down = false;
    dragging = false;
  });
});

/* Ensure featured / catalog course cards always open the detail page */
document.querySelectorAll<HTMLElement>(".course-card").forEach((card) => {
  const link = card.querySelector<HTMLAnchorElement>(".course-card-link, .course-body a[href*='course-details']");
  if (!link) return;
  card.style.cursor = "pointer";
  card.addEventListener("click", (event) => {
    if ((event.target as Element | null)?.closest("a, button")) return;
    window.location.href = link.href;
  });
});

document.querySelector(".contact-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
});

(() => {
  const form = document.getElementById("lead-form") as HTMLFormElement | null;
  if (!form) return;

  const courseSelect = document.getElementById("lead-course") as HTMLSelectElement | null;
  const params = new URLSearchParams(window.location.search);
  const intent = params.get("intent") || "student";
  const courseSlug = params.get("course") || "";
  const courses = window.SYNCPEDIA_COURSES || [];

  if (courseSelect && courses.length) {
    courseSelect.innerHTML = `<option value="">Select a course (optional)</option>` +
      courses.map((c) => `<option value="${c.slug}">${c.title}</option>`).join("");
    if (courseSlug) courseSelect.value = courseSlug;
  }

  const intentInput = form.querySelector<HTMLInputElement>(`input[name="intent"][value="${intent}"]`);
  if (intentInput) {
    intentInput.checked = true;
    form.querySelectorAll(".lead-type").forEach((el) => el.classList.remove("is-active"));
    intentInput.closest(".lead-type")?.classList.add("is-active");
  }

  form.querySelectorAll(".lead-type").forEach((label) => {
    label.addEventListener("click", () => {
      form.querySelectorAll(".lead-type").forEach((el) => el.classList.remove("is-active"));
      label.classList.add("is-active");
    });
  });

  const buildPayload = () => {
    const data = new FormData(form);
    const selectedCourse = courses.find((c) => c.slug === data.get("course"));
    return {
      intent: data.get("intent") || "student",
      name: String(data.get("name") || "").trim(),
      phone: String(data.get("phone") || "").trim(),
      email: String(data.get("email") || "").trim(),
      course: selectedCourse ? selectedCourse.title : (String(data.get("course") || "").trim() || "Not selected"),
      message: String(data.get("message") || "").trim(),
      source: window.location.pathname,
      createdAt: new Date().toISOString()
    };
  };

  const saveLead = (lead: Record<string, any>) => {
    try {
      const key = "syncpedia_leads";
      const existing = JSON.parse(localStorage.getItem(key) || "[]");
      existing.unshift(lead);
      localStorage.setItem(key, JSON.stringify(existing.slice(0, 100)));
    } catch (_) { /* ignore storage errors */ }
  };

  const openLead = (channel: string, lead: Record<string, any>) => {
    const typeLabel = lead.intent === "sales" ? "Direct Sales / Batch Deal" : "Student Enrollment";
    const body = [
      `New Syncpedia Lead (${typeLabel})`,
      `Name: ${lead.name}`,
      `Phone: ${lead.phone}`,
      `Email: ${lead.email}`,
      `Course: ${lead.course}`,
      `Message: ${lead.message || "-"}`,
      `Source: ${lead.source}`
    ].join("\n");

    if (channel === "email") {
      const subject = encodeURIComponent(`[${typeLabel}] ${lead.name} · ${lead.course}`);
      window.location.href = `mailto:hr@syncpedia.in?subject=${subject}&body=${encodeURIComponent(body)}`;
      return;
    }

    const wa = encodeURIComponent(body);
    window.open(`https://wa.me/919032452123?text=${wa}`, "_blank", "noopener");
  };

  form.querySelectorAll<HTMLButtonElement>("button[type='submit']").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const channel = button.dataset.channel || "whatsapp";
      const lead = buildPayload();
      saveLead(lead);
      window.SyncpediaLead?.send({
        type: "contact",
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        intent: lead.intent,
        course: lead.course,
        details: lead
      });
      window.SyncpediaTrack?.("generate_lead", { lead_type: lead.intent, form_id: "lead-form" });
      const original = button.textContent;
      button.textContent = channel === "email" ? "Opening email…" : "Opening WhatsApp…";
      openLead(channel, lead);
      setTimeout(() => {
        button.textContent = original;
        form.reset();
        const student = form.querySelector<HTMLInputElement>('input[name="intent"][value="student"]');
        if (student) {
          student.checked = true;
          form.querySelectorAll(".lead-type").forEach((el) => el.classList.remove("is-active"));
          student.closest(".lead-type")?.classList.add("is-active");
        }
      }, 1200);
    });
  });
})();

/* Troy chatbot is loaded separately via js/troy.js */

document.querySelectorAll<HTMLElement>(".password-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.target || "") as HTMLInputElement | null;
    if (!input) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    button.setAttribute("aria-label", show ? "Hide password" : "Show password");
  });
});

document.querySelectorAll<HTMLFormElement>(".auth-form").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      let session: any = null;
      if (window.SyncpediaAuth) {
        session = await (window.SyncpediaAuth as any).saveFromForm(form);
      }
      const isSignup = document.body.classList.contains("auth-page--signup") || /signup/i.test(location.pathname);
      window.SyncpediaLead?.send({
        type: isSignup ? "signup" : "login",
        name: session?.name || "",
        email: session?.email || (form as any).email?.value || "",
        phone: session?.phone || (form as any).phone?.value || ""
      });
      window.SyncpediaTrack?.(isSignup ? "sign_up" : "login", { method: "email" });
      const next = new URLSearchParams(location.search).get("next");
      window.location.href = next && !next.startsWith("http") ? next : "dashboard.html";
    } catch (err) {
      window.SyncSafe?.logTech?.("auth form", err);
      alert(window.SyncSafe?.friendly?.(err, window.SyncSafe?.SAFE?.signIn) || "Sign-in is temporarily unavailable. Please try again shortly.");
    }
  });
});

document.querySelectorAll(".auth-google").forEach((btn) => {
  btn.addEventListener("click", async () => {
    if (!window.SyncpediaAuth) {
      window.location.href = "dashboard.html";
      return;
    }
    const email = `google.user.${Date.now()}@gmail.com`;
    const token = await (window.SyncpediaAuth as any).sha256(`${email}::google::syncpedia`);
    const session = {
      name: "Google User",
      email,
      phone: "",
      token,
      createdAt: new Date().toISOString(),
      method: "google"
    };
    (window.SyncpediaAuth as any).write(session);
    const isSignup = document.body.classList.contains("auth-page--signup");
    window.SyncpediaLead?.send({ type: isSignup ? "signup" : "login", name: session.name, email });
    window.SyncpediaTrack?.(isSignup ? "sign_up" : "login", { method: "google" });
    window.location.href = "dashboard.html";
  });
});

(() => {
  const section = document.querySelector<HTMLElement>(".how-section");
  const stack = section?.querySelector<HTMLElement>(".steps-stack");
  if (!section || !stack) return;

  const rows = [...stack.querySelectorAll<HTMLElement>(".step-row")];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = window.matchMedia("(max-width: 760px)");
  let current = 0;
  let target = 0;
  let active = -1;
  let raf = 0;

  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

  const readTarget = () => {
    if (!rows.length) return 0;
    if (reduce || mobile.matches) return 1;

    const rect = section.getBoundingClientRect();
    const total = Math.max(section.offsetHeight - window.innerHeight, 1);
    const raw = clamp(-rect.top / total, 0, 1);
    // Finish bar + final step before the section ends,
    // then the sticky pin releases and the whole block scrolls up smoothly.
    return clamp(raw / 0.78, 0, 1);
  };

  const syncActive = (progress) => {
    if (mobile.matches || reduce) {
      rows.forEach((row) => {
        row.classList.add("is-active");
        row.classList.remove("is-passed");
      });
      stack.style.setProperty("--steps-progress", "1");
      return;
    }

    // Hold each step for an equal slice of the scroll, one by one.
    const next = clamp(Math.min(rows.length - 1, Math.floor(progress * rows.length)), 0, rows.length - 1);
    if (next === active) return;
    active = next;
    rows.forEach((row, index) => {
      row.classList.toggle("is-active", index === active);
      row.classList.toggle("is-passed", index < active);
    });
    stack.style.setProperty("--steps-active", String(active));
  };

  const tick = () => {
    target = readTarget();
    const ease = reduce || mobile.matches ? 1 : 0.12;
    current += (target - current) * ease;
    if (Math.abs(target - current) < 0.0008) current = target;
    if (!mobile.matches) {
      stack.style.setProperty("--steps-progress", current.toFixed(4));
    }
    syncActive(current);
    raf = requestAnimationFrame(tick);
  };

  const start = () => {
    if (raf) return;
    raf = requestAnimationFrame(tick);
  };

  start();
  window.addEventListener("resize", () => {
    target = readTarget();
    active = -1;
    syncActive(current);
  }, { passive: true });
  mobile.addEventListener("change", () => {
    active = -1;
    syncActive(current);
  });
})();

(() => {
  const section = document.querySelector<HTMLElement>(".about-journey");
  const sticky = section?.querySelector<HTMLElement>(".journey-sticky");
  const track = section?.querySelector<HTMLElement>(".journey-track");
  const cards = [...(section?.querySelectorAll<HTMLElement>(".journey-card") || [])];
  if (!section || !sticky || !track || cards.length < 2) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = window.matchMedia("(max-width: 760px)");
  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
  let current = 0;
  let target = 0;
  let gapPx = 151;

  const measureGap = () => {
    const probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;width:4cm;pointer-events:none;";
    document.body.appendChild(probe);
    gapPx = probe.offsetWidth || 151;
    probe.remove();
  };

  const readTarget = () => {
    if (mobile.matches) return 1;
    const rect = section.getBoundingClientRect();
    const total = Math.max(section.offsetHeight - sticky.offsetHeight, 1);
    return clamp(-rect.top / total, 0, 1);
  };

  const paint = (progress) => {
    const cardWidth = cards[0]?.offsetWidth || track.clientWidth * 0.5;
    // Final pose ends flush with the right edge of the track, no leftover gap.
    const spans = Math.max(cards.length - 1, 1);
    const flushStep = Math.max((track.clientWidth - cardWidth) / spans, 0);
    const endStep = Math.max(gapPx, flushStep);
    // Start closer: cards nearly side-by-side with a tight gap, not a wide empty strip.
    const startStep = Math.max(cardWidth * 0.78, endStep + 36);
    const motion = clamp(progress / 0.8, 0, 1);
    const eased = motion * motion * (3 - 2 * motion);
    const step = startStep + (endStep - startStep) * eased;

    cards.forEach((card, index) => {
      if (mobile.matches) {
        card.style.setProperty("--journey-x", "0px");
        card.style.setProperty("--journey-opacity", "1");
        return;
      }

      card.style.setProperty("--journey-x", `${(step * index).toFixed(1)}px`);
      card.style.setProperty("--journey-opacity", "1");
    });
  };

  const tick = () => {
    target = readTarget();
    current += (target - current) * (reduce ? 1 : 0.075);
    if (Math.abs(target - current) < 0.0005) current = target;
    paint(current);
    requestAnimationFrame(tick);
  };

  measureGap();
  mobile.addEventListener("change", () => {
    measureGap();
    current = readTarget();
    paint(current);
  });
  window.addEventListener("resize", measureGap, { passive: true });
  requestAnimationFrame(tick);
})();

(() => {
  const section = document.querySelector<HTMLElement>(".about-values");
  const sticky = section?.querySelector<HTMLElement>(".values-sticky");
  const stack = section?.querySelector<HTMLElement>(".values-cards");
  const cards = [...(section?.querySelectorAll<HTMLElement>(".value-card") || [])];
  if (!section || !sticky || !stack || cards.length < 2) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = window.matchMedia("(max-width: 760px)");
  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
  let current = 0;
  let startStep = 300;
  let endStep = 56;

  const measure = () => {
    if (mobile.matches) {
      stack.style.removeProperty("height");
      section.style.removeProperty("height");
      cards.forEach((card) => card.style.removeProperty("--value-y"));
      return;
    }
    const cardH = cards[0]?.offsetHeight || 232;
    // Start: each card fully separated below the previous one (no overlap).
    startStep = cardH + 24;
    // End: tight overlap so only the top notch/icon of lower cards peeks out.
    endStep = 58;
    // Reserve room for the fully separated starting layout.
    stack.style.height = `${cardH + startStep * (cards.length - 1)}px`;
    // Keep section height tight: sticky viewport + scroll room for the stack moves.
    const scrollRoom = Math.round(window.innerHeight * 0.3);
    section.style.height = `${Math.max(sticky.offsetHeight + scrollRoom, Math.round(window.innerHeight * 1.05))}px`;
  };

  const readTarget = () => {
    if (mobile.matches) return 1;
    const rect = section.getBoundingClientRect();
    const total = Math.max(section.offsetHeight - sticky.offsetHeight, 1);
    return clamp(-rect.top / total, 0, 1);
  };

  const paint = (progress) => {
    // Each card collapses one-by-one: card 1 settles onto card 0,
    // then card 2 settles onto the stack, and so on.
    const moves = Math.max(cards.length - 1, 1);
    // Leave a short hold after the final card settles, then release.
    const usable = 0.88;
    const slice = usable / moves;

    cards.forEach((card, index) => {
      if (mobile.matches) {
        card.style.setProperty("--value-y", "0px");
        return;
      }
      if (index === 0) {
        card.style.setProperty("--value-y", "0px");
        return;
      }

      // How far this card's own move has progressed (0 = still separated, 1 = settled).
      // Sum the gaps from cards above: settled ones use endStep,
      // this card interpolates, cards below stay at startStep.
      let y = 0;
      for (let i = 1; i <= index; i += 1) {
        const iStart = (i - 1) * slice;
        const iLocal = clamp((progress - iStart) / slice, 0, 1);
        const iEased = iLocal * iLocal * (3 - 2 * iLocal);
        y += startStep + (endStep - startStep) * iEased;
      }
      card.style.setProperty("--value-y", `${y.toFixed(1)}px`);
    });
  };

  const tick = () => {
    const target = readTarget();
    current += (target - current) * (reduce ? 1 : 0.045);
    if (Math.abs(target - current) < 0.0004) current = target;
    paint(current);
    requestAnimationFrame(tick);
  };

  measure();
  mobile.addEventListener("change", () => {
    measure();
    current = readTarget();
    paint(current);
  });
  window.addEventListener("resize", measure, { passive: true });
  requestAnimationFrame(tick);
})();

(() => {
  const title = document.querySelector(".about-scroll-title");
  if (!title) return;

  const words = [...title.querySelectorAll<HTMLElement>(".scroll-word")];
  if (!words.length) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

  let current = 0;
  let target = 0;
  let raf = 0;

  const readTarget = () => {
    const rect = title.getBoundingClientRect();
    const view = window.innerHeight || 1;
    // Longer scroll range so darkening stays slower and lags behind.
    return clamp((view * 0.55 - rect.top) / (view * 1.35), 0, 1);
  };

  const paint = (progress) => {
    words.forEach((word, index) => {
      const start = (index / words.length) * 0.72;
      const end = start + 0.42;
      const local = clamp((progress - start) / Math.max(end - start, 0.001), 0, 1);
      // Ease-out so each word darkens gently instead of snapping.
      const eased = 1 - Math.pow(1 - local, 2.2);
      word.style.setProperty("--word-dark", eased.toFixed(3));
    });
  };

  const tick = () => {
    target = readTarget();
    current += (target - current) * 0.045; // lag behind scroll
    if (Math.abs(target - current) < 0.0005) current = target;
    paint(current);
    raf = requestAnimationFrame(tick);
  };

  if (reduce) {
    words.forEach((word) => word.style.setProperty("--word-dark", "1"));
    return;
  }

  raf = requestAnimationFrame(tick);
  window.addEventListener("resize", () => {
    target = readTarget();
  }, { passive: true });
})();
