/* Troy | Syncpedia's unique admissions guide chatbot.
   Swap the reply() body later when you drop in your LLM endpoint. */
(() => {
  if (document.body.classList.contains("auth-page")) return;
  if (document.body.classList.contains("dash-page")) return;
  if (document.body.classList.contains("admin-page")) return;
  if (document.querySelector(".troy-root")) return;

  const PHONE = "9032452123";
  const WA = `https://wa.me/91${PHONE}?text=${encodeURIComponent("Hi Syncpedia, Troy sent me. I want course details.")}`;
  const EMAIL = "hr@syncpedia.in";
  const OFFICE = "4th Floor, Plot No. 853, Road No. 45, Madhapur, Hyderabad 500081";

  const courses = Array.isArray(window.SYNCPEDIA_COURSES) ? window.SYNCPEDIA_COURSES : [];
  const faculty = Array.isArray(window.SYNCPEDIA_FACULTY) ? window.SYNCPEDIA_FACULTY : [];

  const assetPrefix = location.pathname.includes("/blogs/") ? "../" : "";
  const botIcon = `${assetPrefix}assets/troy-bot.png`;

  const root = document.createElement("div");
  root.className = "troy-root";
  root.innerHTML = `
    <button type="button" class="troy-launcher" aria-label="Ask Troy | Syncpedia guide">
      <span class="troy-tip" aria-hidden="true">Ask Troy</span>
      <span class="troy-orb">
        <img src="${botIcon}" alt="">
      </span>
      <span class="troy-ping" aria-hidden="true"></span>
    </button>
    <section class="troy-panel" role="dialog" aria-label="Troy chatbot" aria-hidden="true">
      <header class="troy-head">
        <div class="troy-avatar" aria-hidden="true"><img src="${botIcon}" alt=""></div>
        <div class="troy-head-meta">
          <p class="troy-name">Troy</p>
          <p class="troy-role">Your Syncpedia course guide</p>
          <span class="troy-status"><i></i> Online now</span>
        </div>
        <button type="button" class="troy-close" aria-label="Close chat">×</button>
      </header>
      <div class="troy-quick" role="list">
        <button type="button" class="troy-chip" data-q="Show me popular courses">Courses</button>
        <button type="button" class="troy-chip" data-q="I want to enroll">Enroll</button>
        <button type="button" class="troy-chip" data-q="Who are the mentors?">Mentors</button>
        <button type="button" class="troy-chip" data-q="Where is your office?">Office</button>
        <button type="button" class="troy-chip" data-q="Talk to admissions">Admissions</button>
      </div>
      <div class="troy-log" aria-live="polite"></div>
      <form class="troy-composer">
        <input type="text" name="message" placeholder="Ask Troy anything…" autocomplete="off" required>
        <button class="troy-send" type="submit" aria-label="Send">
          <svg viewBox="0 0 24 24"><path d="M5 12h12"/><path d="m13 6 6 6-6 6"/></svg>
        </button>
      </form>
      <div class="troy-handlinks">
        <a class="troy-call" href="tel:${PHONE}">Call</a>
        <a class="troy-wa" href="${WA}" target="_blank" rel="noopener">WhatsApp</a>
      </div>
    </section>
  `;
  document.body.appendChild(root);

  const launcher = root.querySelector<HTMLElement>(".troy-launcher")!;
  const panel = root.querySelector<HTMLElement>(".troy-panel")!;
  const closer = root.querySelector<HTMLElement>(".troy-close")!;
  const log = root.querySelector<HTMLElement>(".troy-log")!;
  const form = root.querySelector<HTMLFormElement>(".troy-composer")!;
  const input = form.querySelector("input")!;

  const open = () => {
    panel.classList.add("is-open");
    panel.setAttribute("aria-hidden", "false");
    launcher.classList.add("is-open");
    document.dispatchEvent(new CustomEvent("troy:open"));
    if (!log.dataset.greeted) {
      log.dataset.greeted = "1";
      addBot("Hey, I'm Troy, Syncpedia's course guide.\nAsk me about courses, mentors, fees, or enrollment. Or tap a chip above.");
    }
    setTimeout(() => input.focus(), 180);
  };

  const close = () => {
    panel.classList.remove("is-open");
    panel.setAttribute("aria-hidden", "true");
    launcher.classList.remove("is-open");
  };

  launcher.addEventListener("click", open);
  closer.addEventListener("click", close);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && panel.classList.contains("is-open")) close();
  });

  root.querySelectorAll<HTMLElement>(".troy-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      open();
      send(chip.dataset.q);
    });
  });

  const addMsg = (text, who) => {
    const bubble = document.createElement("div");
    bubble.className = `troy-msg ${who}`;
    bubble.innerHTML = text;
    log.appendChild(bubble);
    log.scrollTop = log.scrollHeight;
  };

  const addBot = (text) => addMsg(linkify(text), "bot");
  const addUser = (text) => addMsg(escapeHtml(text), "user");

  const showTyping = () => {
    const tip = document.createElement("div");
    tip.className = "troy-typing";
    tip.innerHTML = "<span></span><span></span><span></span>";
    log.appendChild(tip);
    log.scrollTop = log.scrollHeight;
    return tip;
  };

  const escapeHtml = (value) =>
    value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  const linkify = (value) =>
    escapeHtml(value)
      .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
      .replace(/\b((?:course-details|courses|contact|mentors|mentor-details|about)\.html(?:\?[^\s<]*)?)/g, '<a href="$1">$1</a>')
      .replace(/([\w.+-]+@[\w.-]+\.\w+)/g, '<a href="mailto:$1">$1</a>')
      .replace(/\b(9032452123)\b/g, '<a href="tel:$1">$1</a>');

  const findCourses = (query) => {
    const q = query.toLowerCase();
    return courses
      .filter((course) => {
        const hay = `${course.title} ${course.slug} ${course.blurb || ""} ${course.category || ""}`.toLowerCase();
        return q.split(/\s+/).some((token) => token.length > 2 && hay.includes(token));
      })
      .slice(0, 4);
  };

  /* Local brain  -  replace this function with your LLM call when ready. */
  const reply = (raw) => {
    const text = raw.trim();
    const q = text.toLowerCase();

    if (/^(hi|hello|hey|hola|namaste)\b/.test(q)) {
      return "Hey! I'm Troy. Want course suggestions, enrollment help, or our office details?";
    }

    if (/mentor|faculty|teacher|instructor/.test(q)) {
      if (!faculty.length) {
        return "Our mentors include Chandra Hasa Gunisetty (QA Lead), Tejasree Desamsetty (Full Stack), and Akhil Gunisetty (Career Mentorship). See mentors.html for more.";
      }
      const list = faculty.map((person) => `• ${person.name} · ${person.role}`).join("\n");
      return `Meet the Syncpedia mentors:\n${list}\n\nWant a course with one of them? Ask me the topic.`;
    }

    if (/office|address|location|where|madhapur|hyderabad|visit/.test(q)) {
      return `Come visit us:\n${OFFICE}\n\nCall ${PHONE} or email ${EMAIL}. Instagram: @syncpedia.technologies`;
    }

    if (/whatsapp|wa\b|chat with human|talk to (a )?person|admissions|sales|call|phone|contact|email/.test(q)) {
      return `Happy to connect you with admissions.\n• Call: ${PHONE}\n• WhatsApp: tap the green button below\n• Email: ${EMAIL}\n• Form: contact.html\n\nTell me if you're a student or a college/company batch deal.`;
    }

    if (/enroll|join|register|sign ?up|fee|price|cost|payment/.test(q)) {
      return "Enrollment is simple:\n1) Pick a course on courses.html\n2) Open the detail page\n3) Hit Enroll / Get Lead Help, or WhatsApp us from here.\n\nShare the course name and I'll guide the next step.";
    }

    if (/popular|best|recommend|suggest|course/.test(q) || findCourses(q).length) {
      const hits = findCourses(q);
      const picks = (hits.length ? hits : courses.slice(0, 4)).map((course) => {
        const href = `course-details.html?c=${encodeURIComponent(course.slug)}`;
        return `• ${course.title} · ${href}`;
      });
      if (!picks.length) {
        return "Browse the full catalog on courses.html. we have 34+ programs from AI to Full Stack, QA, Cloud, and more.";
      }
      return `${hits.length ? "Here's what matches:" : "Popular picks right now:"}\n${picks.join("\n")}\n\nSay a course name for a short overview.`;
    }

    if (/ai|python|java|full.?stack|data|cloud|aws|devops|cyber|testing|ui|ux|machine learning/.test(q)) {
      const hits = findCourses(q);
      if (hits.length) {
        const first = hits[0];
        return `${first.title}\n${first.blurb || "Hands-on Syncpedia program with mentor support."}\nLevel: ${first.level || "All levels"} · ${first.duration || "Flexible pace"}\nOpen: course-details.html?c=${encodeURIComponent(first.slug)}`;
      }
    }

    if (/instagram|social|90k/.test(q)) {
      return "Follow Syncpedia on Instagram @syncpedia.technologies  -  90K+ community updates, tips, and learner wins.";
    }

    if (/thank|thanks|cool|great|awesome/.test(q)) {
      return "Anytime. I'm right here if you need another nudge. Troy out ✌️";
    }

    return "I can help with courses, mentors, enrollment, fees, or our Madhapur office.\nTry: \"show AI courses\" · \"I want to enroll\" · \"office address\"\nOr tap WhatsApp below for a human from admissions.";
  };

  const send = (text) => {
    const message = String(text || "").trim();
    if (!message) return;
    addUser(message);
    input.value = "";
    document.dispatchEvent(new CustomEvent("troy:send", { detail: { length: message.length } }));
    if (/enroll|admission|call|whatsapp|price|fee|join/i.test(message)) {
      document.dispatchEvent(new CustomEvent("troy:lead"));
    }
    const tip = showTyping();
    const wait = 480 + Math.min(900, message.length * 18);
    setTimeout(() => {
      tip.remove();
      addBot(reply(message));
    }, wait);
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    send(input.value);
  });

  /* Hook for future LLM wiring:
     window.TroyAsk = async (prompt) => { ... return string ... }
     If present, reply() can be swapped to await window.TroyAsk(text). */
  window.TroyChat = { open, close, send };
})();
