/* Renders the course catalogue and the dynamic course-details page
   from the shared window.SYNCPEDIA_COURSES dataset. */
(function () {
  const courses = window.SYNCPEDIA_COURSES || [];
  const bySlug = window.SYNCPEDIA_COURSES_BY_SLUG || {};
  const faculty = window.SYNCPEDIA_FACULTY || [];
  if (!courses.length) return;

  // Animate freshly injected cards regardless of main.js load order.
  const revealCards = (els) => {
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("visible"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    els.forEach((el) => io.observe(el));
  };

  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
  const detailUrl = (c) => `course-details.html?c=${encodeURIComponent(c.slug)}`;

  /* ---------- Nav dropdown (all pages) ---------- */
  const navGrid = document.querySelector(".nav-courses-grid");
  if (navGrid) {
    navGrid.innerHTML = courses.map((c) => `
      <a class="nav-course-card" href="${detailUrl(c)}">
        <strong>${esc(c.title)}</strong>
        <p>${esc(c.blurb)}</p>
        <span>Learn More →</span>
      </a>`).join("");
  }

  /* ---------- Catalog grid (courses.html) ---------- */
  const grid = document.getElementById("courses-grid");
  const filterBar = document.getElementById("course-filters");

  const cardHtml = (c) => `
    <article class="course-card ${c.accent} reveal" data-field="${esc(c.field)}">
      <a class="course-card-link" href="${detailUrl(c)}" aria-label="${esc(c.title)}"></a>
      <div class="course-top">
        <strong>${esc(c.price)}</strong><small>(one-time)</small>
        <span class="tag green">${esc(c.field)}</span>
        <span class="tag blue">${esc(c.topic)}</span>
      </div>
      <div class="course-visual">
        <img src="${esc(c.photo)}" alt="${esc(c.title)}" loading="lazy">
        <img class="visual-sticker" src="assets/doodle-star.png" alt="">
      </div>
      <div class="course-body">
        <span class="author">By: ${esc(c.author)}</span>
        <h3>${esc(c.title)}</h3>
        <p>${esc(c.blurb)}</p>
        <a href="${detailUrl(c)}">Learn More →</a>
      </div>
    </article>`;

  if (grid) {
    grid.innerHTML = courses.map(cardHtml).join("");

    if (filterBar) {
      const fields = ["All", ...Array.from(new Set(courses.map((c) => c.field)))];
      filterBar.innerHTML = fields.map((f, i) =>
        `<button type="button" class="course-filter${i === 0 ? " is-active" : ""}" data-field="${esc(f)}">${esc(f)}</button>`
      ).join("");

      filterBar.addEventListener("click", (e) => {
        const btn = (e.target as Element | null)?.closest(".course-filter") as HTMLElement | null;
        if (!btn) return;
        filterBar.querySelectorAll(".course-filter").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        const field = btn.dataset.field;
        grid.querySelectorAll(".course-card").forEach((card) => {
          const el = card as HTMLElement;
          el.style.display = (field === "All" || el.dataset.field === field) ? "" : "none";
        });
      });
    }

    revealCards(grid.querySelectorAll(".reveal"));
  }

  /* ---------- Course detail page (course-details.html) ---------- */
  const content = document.getElementById("course-content");
  if (content) {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("c");
    const course = (slug && bySlug[slug]) || courses[0];
    const enrolledShort = String(course.enrolled || "").replace(/\s*Students?/i, "").trim();

    document.title = `${course.title} | Syncpedia`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", `${course.title} · ${course.blurb}`);

    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    setText("course-title", course.title);
    setText("course-lead", course.blurb);

    const crumb = document.getElementById("course-breadcrumb");
    if (crumb) crumb.innerHTML = `Home / <a href="courses.html">Courses</a> / <span>${esc(course.title)}</span>`;

    const tags = document.getElementById("course-tags");
    if (tags) {
      tags.innerHTML = `
        <span class="detail-tag detail-tag-green">${esc(course.field)}</span>
        <span class="detail-tag detail-tag-blue">${esc(course.topic)}</span>`;
    }

    const chips = document.getElementById("course-meta-chips");
    if (chips) {
      chips.innerHTML = `
        <li><strong>${esc(course.level)}</strong><span>Level</span></li>
        <li><strong>${esc(course.lectures)}</strong><span>Curriculum</span></li>
        <li><strong>${esc(course.duration)}</strong><span>Duration</span></li>
        <li><strong>${esc(enrolledShort)}</strong><span>Students</span></li>`;
    }

    const instructor = document.getElementById("course-instructor");
    if (instructor) {
      const mentorHref = course.authorId
        ? `mentor-details.html?m=${encodeURIComponent(course.authorId)}`
        : "mentors.html";
      instructor.innerHTML = `
        <img src="${esc(course.authorPhoto || "assets/mentor-chandra.png")}" alt="${esc(course.author)}">
        <span>Taught by <strong><a href="${mentorHref}">${esc(course.author)}</a></strong> · ${esc(course.authorRole || "Syncpedia Mentor")}</span>`;
    }

    const heroImg = document.getElementById("course-hero-img") as HTMLImageElement | null;
    if (heroImg) { heroImg.src = String(course.photo || ""); heroImg.alt = String(course.title || ""); }

    const audience = [
      { title: "Beginners", text: `Starting ${course.title} from scratch and want a clear path.` },
      { title: "Students & grads", text: "Building a portfolio and interview-ready skills." },
      { title: "Working pros", text: `Upskilling into ${course.field.toLowerCase()} roles with practical projects.` }
    ];

    const includes = [
      { icon: "▣", label: "Level", value: course.level },
      { icon: "☰", label: "Lectures", value: course.lectures },
      { icon: "◷", label: "Duration", value: course.duration },
      { icon: "☺", label: "Enrolled", value: course.enrolled },
      { icon: "✦", label: "Certificate", value: "Yes, on completion" },
      { icon: "◎", label: "Access", value: "Lifetime after enroll" }
    ];

    content.innerHTML = `
      <article class="detail-block">
        <p class="detail-kicker">Overview</p>
        <h2>What this course covers</h2>
        <p class="detail-overview">${esc(course.overview)}</p>
        <div class="detail-highlight">
          <strong>Outcome</strong>
          <p>Finish with practical skills and a portfolio-ready project in ${esc(course.title)} you can use for jobs, freelancing, or your next role.</p>
        </div>
      </article>

      <article class="detail-block" id="learn">
        <p class="detail-kicker">Skills</p>
        <h2>What you'll learn</h2>
        <ul class="learn-grid">
          ${(course.learn || []).map((l) => `<li><span aria-hidden="true">✓</span><p>${esc(l)}</p></li>`).join("")}
        </ul>
      </article>

      <article class="detail-block">
        <p class="detail-kicker">Audience</p>
        <h2>Who this course is for</h2>
        <div class="audience-grid">
          ${audience.map((a) => `
            <div class="audience-card">
              <strong>${esc(a.title)}</strong>
              <p>${esc(a.text)}</p>
            </div>`).join("")}
        </div>
      </article>

      <article class="detail-block">
        <p class="detail-kicker">Before you start</p>
        <h2>Prerequisites</h2>
        <ul class="prereq-list">
          <li>Basic computer and internet skills</li>
          <li>Curiosity and consistency to practise weekly</li>
          <li>Open to learners of every background</li>
        </ul>
      </article>

      <article class="detail-block" id="curriculum">
        <p class="detail-kicker">Syllabus</p>
        <h2>Curriculum overview</h2>
        <p class="detail-section-lead">${esc((course.syllabus || []).length)} modules · project-based lessons · certificate on completion</p>
        <div class="curriculum">
          ${(course.syllabus || []).map((m, i) => `
            <details${i === 0 ? " open" : ""}>
              <summary>
                <span class="curriculum-index">${String(i + 1).padStart(2, "0")}</span>
                <span class="curriculum-title">Module ${i + 1}: ${esc(m)}</span>
              </summary>
              <p>Hands-on lessons, examples, and a guided exercise covering ${esc(m.toLowerCase())}.</p>
            </details>`).join("")}
        </div>
      </article>

      <article class="detail-block detail-outcome-block">
        <div class="detail-outcome-card">
          <p class="detail-kicker">After the course</p>
          <h2>You'll walk away ready</h2>
          <p class="detail-outcome">By completing this course, you will have the practical skills and a portfolio project in ${esc(course.title)} to confidently move forward in your career.</p>
          <ul class="outcome-points">
            <li>Job-ready ${esc(course.field.toLowerCase())} fundamentals</li>
            <li>A completed capstone you can showcase</li>
            <li>Certificate of completion from Syncpedia</li>
          </ul>
        </div>
      </article>

      <article class="detail-block">
        <p class="detail-kicker">Faculty</p>
        <h2>Learn with our mentors</h2>
        <div class="mentor-row mentor-row-three">
          ${(faculty.length ? faculty : [{
            name: course.author,
            role: course.authorRole || "Syncpedia Mentor",
            photo: course.authorPhoto || "assets/mentor-chandra.png",
            blurb: "Guides projects, reviews progress, and keeps learning practical.",
            id: course.authorId || "chandra"
          }]).map((m) => `
            <figure class="mentor-card">
              <a href="mentor-details.html?m=${encodeURIComponent(m.id)}" aria-label="${esc(m.name)}">
                <img src="${esc(m.photo)}" alt="${esc(m.name)}">
              </a>
              <figcaption>
                <strong><a href="mentor-details.html?m=${encodeURIComponent(m.id)}">${esc(m.name)}</a></strong>
                <span>${esc(m.role)}</span>
                <p>${esc(m.blurb)}</p>
              </figcaption>
            </figure>`).join("")}
        </div>
      </article>`;

    const side = document.getElementById("course-side");
    if (side) {
      side.innerHTML = `
        <div class="detail-card-thumb">
          <img src="${esc(course.photo)}" alt="${esc(course.title)}">
        </div>
        <p class="detail-price"><strong>${esc(course.price)}</strong> <small>one-time payment</small></p>
        <p class="detail-price-note">Full access · certificate included</p>
        <button type="button" class="button button-orange" data-buy-course="${esc(course.slug)}" data-buy-title="${esc(course.title)}">Buy with Razorpay</button>
        <a class="button button-dark detail-side-secondary" href="https://students.syncpedia.in/signup.html">Student dashboard</a>
        <a class="button button-dark detail-side-secondary" href="https://wa.me/919032452123?text=${encodeURIComponent(`Hi Syncpedia, I want to enroll in ${course.title}. Please guide me.`)}" target="_blank" rel="noopener">WhatsApp Admissions</a>
        <h3>This course includes</h3>
        <ul class="meta-list">
          ${includes.map((item) => `
            <li><span>${item.icon}</span><em>${esc(item.label)}</em><b>${esc(item.value)}</b></li>`).join("")}
        </ul>
        <div class="detail-guarantee">
          <strong>Learn with confidence</strong>
          <p>Expert mentors, structured modules, and lifetime access after enrollment.</p>
        </div>`;
    }

    const related = document.getElementById("related-grid");
    if (related) {
      const others = courses.filter((c) => c.slug !== course.slug && c.field === course.field);
      const pick = (others.length >= 2 ? others : courses.filter((c) => c.slug !== course.slug)).slice(0, 3);
      related.innerHTML = pick.map(cardHtml).join("");
      revealCards(related.querySelectorAll(".reveal"));
    }
  }
})();
