/**
 * Syncpedia Students Chatbot embed — paste on syncpedia.in pages.
 *
 *   <script>
 *     window.TROY_API = "https://YOUR-TROY-HOST";
 *   </script>
 *   <script src="https://YOUR-TROY-HOST/troy-syncpedia-students.js" defer></script>
 *   <div id="troy-students-chat"></div>
 *   <!-- optional dedicated review mount -->
 *   <div id="troy-students-review"></div>
 */
(function () {
  var api = (window.TROY_API || "").replace(/\/$/, "");
  if (!api) {
    console.warn("[TroyStudents] Set window.TROY_API to your TROY host.");
    return;
  }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === "style" && typeof attrs[k] === "object") {
          Object.assign(n.style, attrs[k]);
        } else if (k === "text") n.textContent = attrs[k];
        else n.setAttribute(k, attrs[k]);
      });
    }
    (kids || []).forEach(function (c) {
      if (c) n.appendChild(c);
    });
    return n;
  }

  function mountChat(root) {
    var log = el("div", {
      style: {
        maxHeight: "280px",
        overflowY: "auto",
        fontFamily: "system-ui,sans-serif",
        fontSize: "14px",
        lineHeight: "1.45",
        marginBottom: "10px",
        padding: "8px",
        background: "#f7f7f5",
        borderRadius: "8px",
      },
    });
    var input = el("input", {
      type: "text",
      placeholder: "Ask about courses, fees, admissions…",
      style: {
        flex: "1",
        padding: "10px 12px",
        border: "1px solid #ccc",
        borderRadius: "8px",
        fontSize: "14px",
      },
    });
    var btn = el("button", {
      type: "button",
      text: "Ask",
      style: {
        padding: "10px 16px",
        border: "none",
        borderRadius: "8px",
        background: "#111",
        color: "#fff",
        cursor: "pointer",
        fontSize: "14px",
      },
    });
    var row = el(
      "div",
      { style: { display: "flex", gap: "8px" } },
      [input, btn]
    );
    var wrap = el(
      "div",
      {
        style: {
          maxWidth: "480px",
          border: "1px solid #e5e5e5",
          borderRadius: "12px",
          padding: "14px",
          background: "#fff",
        },
      },
      [
        el("div", {
          text: "Syncpedia Students",
          style: { fontWeight: "700", marginBottom: "8px", fontSize: "15px" },
        }),
        log,
        row,
      ]
    );
    root.appendChild(wrap);

    function add(role, text) {
      var line = el("div", {
        style: { marginBottom: "8px" },
      });
      line.innerHTML =
        "<strong>" +
        (role === "you" ? "You" : "Bot") +
        ":</strong> " +
        String(text || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/\n/g, "<br/>");
      log.appendChild(line);
      log.scrollTop = log.scrollHeight;
    }

    async function ask() {
      var q = (input.value || "").trim();
      if (!q) return;
      input.value = "";
      add("you", q);
      btn.disabled = true;
      try {
        var r = await fetch(api + "/api/troy/syncpedia/students/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ message: q }),
        });
        var data = await r.json();
        add("bot", data.answer || data.brief || data.error || "No reply");
      } catch (e) {
        add("bot", "Could not reach TROY students chatbot.");
      }
      btn.disabled = false;
    }

    btn.addEventListener("click", ask);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") ask();
    });
    add(
      "bot",
      "Hi — ask me about Syncpedia courses and admissions. I answer from the live website."
    );
  }

  function mountReview(root) {
    var status = el("div", {
      style: {
        fontFamily: "system-ui,sans-serif",
        fontSize: "13px",
        marginTop: "8px",
        color: "#444",
      },
    });
    var rating = el("select", {
      style: {
        padding: "8px 10px",
        borderRadius: "8px",
        border: "1px solid #ccc",
        fontSize: "14px",
      },
    });
    [5, 4, 3, 2, 1].forEach(function (n) {
      var o = el("option", { value: String(n), text: n + " star" + (n === 1 ? "" : "s") });
      if (n === 5) o.selected = true;
      rating.appendChild(o);
    });
    var text = el("textarea", {
      rows: "3",
      placeholder: "What did you think of the course?",
      style: {
        width: "100%",
        boxSizing: "border-box",
        padding: "10px 12px",
        border: "1px solid #ccc",
        borderRadius: "8px",
        fontSize: "14px",
        fontFamily: "system-ui,sans-serif",
        marginTop: "8px",
        resize: "vertical",
      },
    });
    var name = el("input", {
      type: "text",
      placeholder: "Name (optional)",
      style: {
        width: "100%",
        boxSizing: "border-box",
        padding: "8px 10px",
        border: "1px solid #ccc",
        borderRadius: "8px",
        fontSize: "14px",
        marginTop: "8px",
      },
    });
    var course = el("input", {
      type: "text",
      placeholder: "Course (optional)",
      style: {
        width: "100%",
        boxSizing: "border-box",
        padding: "8px 10px",
        border: "1px solid #ccc",
        borderRadius: "8px",
        fontSize: "14px",
        marginTop: "8px",
      },
    });
    var btn = el("button", {
      type: "button",
      text: "Submit review",
      style: {
        marginTop: "10px",
        padding: "10px 16px",
        border: "none",
        borderRadius: "8px",
        background: "#ff662a",
        color: "#fff",
        cursor: "pointer",
        fontSize: "14px",
      },
    });
    var wrap = el(
      "div",
      {
        style: {
          maxWidth: "480px",
          border: "1px solid #e5e5e5",
          borderRadius: "12px",
          padding: "14px",
          background: "#fff",
          marginTop: root.id === "troy-students-chat" ? "12px" : "0",
        },
      },
      [
        el("div", {
          text: "Leave a student review",
          style: { fontWeight: "700", marginBottom: "8px", fontSize: "15px" },
        }),
        el("div", {
          text: "Rating",
          style: { fontSize: "12px", color: "#666", marginBottom: "4px" },
        }),
        rating,
        text,
        name,
        course,
        btn,
        status,
      ]
    );
    root.appendChild(wrap);

    btn.addEventListener("click", async function () {
      var body = (text.value || "").trim();
      var stars = Number(rating.value);
      if (!body || !(stars >= 1 && stars <= 5)) {
        status.textContent = "Please add a rating and a short review.";
        return;
      }
      btn.disabled = true;
      status.textContent = "Sending…";
      try {
        var r = await fetch(api + "/api/troy/syncpedia/students/review", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            rating: stars,
            text: body,
            name: (name.value || "").trim() || undefined,
            course: (course.value || "").trim() || undefined,
            source: "chatbot",
          }),
        });
        var data = await r.json();
        if (!r.ok) throw new Error(data.error || "Review failed");
        status.textContent = data.brief || "Thanks — your review was saved.";
        text.value = "";
      } catch (e) {
        status.textContent = "Could not save review. Please try again shortly.";
      }
      btn.disabled = false;
    });
  }

  function boot() {
    var chatRoot =
      document.getElementById("troy-students-chat") ||
      document.querySelector("[data-troy-students-chat]");
    var reviewRoot =
      document.getElementById("troy-students-review") ||
      document.querySelector("[data-troy-students-review]");

    if (chatRoot) {
      mountChat(chatRoot);
      if (!reviewRoot) mountReview(chatRoot);
    }
    if (reviewRoot) mountReview(reviewRoot);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  window.TroyStudentsChat = {
    ask: function (message) {
      return fetch(api + "/api/troy/syncpedia/students/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: message }),
      }).then(function (r) {
        return r.json();
      });
    },
    review: function (payload) {
      return fetch(api + "/api/troy/syncpedia/students/review", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload || {}),
      }).then(function (r) {
        return r.json();
      });
    },
  };
})();
