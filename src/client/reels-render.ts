/* Renders continuous 9:16 Instagram reel testimonial marquee. */
(() => {
  const mount = document.getElementById("reels-track");
  if (!mount) return;

  const items = Array.isArray(window.SYNCPEDIA_REELS) ? window.SYNCPEDIA_REELS : [];
  if (!items.length) return;

  const assetPrefix = location.pathname.includes("/blogs/") ? "../" : "";
  const API = window.SYNCPEDIA_TRACKING?.appsApi || window.SYNCPEDIA_APPS_API || "http://localhost:8790";

  const shortcode = (url) => {
    const m = String(url || "").match(/instagram\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/i);
    return m ? m[1] : "";
  };

  const escapeHtml = (value) => String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  const resolveThumb = async (item) => {
    const code = shortcode(item.url);
    const fallbackLocal = code ? `${assetPrefix}assets/reels/${code}.jpg` : "";

    if (item.thumbnail) {
      return item.thumbnail.startsWith("http") ? item.thumbnail : assetPrefix + item.thumbnail;
    }

    if (fallbackLocal) {
      try {
        const probe = await fetch(fallbackLocal, { method: "HEAD" });
        if (probe.ok) return fallbackLocal;
      } catch (_) {}
    }

    if (!item.url) return `${assetPrefix}assets/syncpedia-logo.png`;

    try {
      const res = await fetch(`${API}/api/instagram/thumbnail?url=${encodeURIComponent(item.url)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.thumbnail) {
          return data.thumbnail.startsWith("http") || data.thumbnail.startsWith("assets/")
            ? (data.thumbnail.startsWith("assets/") ? assetPrefix + data.thumbnail : data.thumbnail)
            : data.thumbnail;
        }
      }
    } catch (_) {}

    return fallbackLocal || `${assetPrefix}assets/syncpedia-logo.png`;
  };

  const cardHtml = (item, thumb, index) => {
    const href = escapeHtml(item.url);
    const code = escapeHtml(shortcode(item.url));
    const label = `Student review ${index + 1}`;
    const thumbSrc = escapeHtml(thumb);
    return `
      <article class="reel-card">
        <button class="reel-watch" type="button" data-reel-code="${code}" data-reel-url="${href}" data-reel-thumb="${thumbSrc}" aria-label="Play ${label} on this website">
          <span class="reel-polaroid">
            <span class="reel-frame">
              <img src="${thumbSrc}" alt="${label} thumbnail" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${assetPrefix}assets/syncpedia-logo.png'">
              <span class="reel-play" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5L8 5.5Z"/></svg>
              </span>
              <span class="reel-ig" aria-hidden="true">
                <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1"/></svg>
              </span>
            </span>
            <span class="reel-react" aria-hidden="true"><i>♥</i><b>•</b></span>
          </span>
        </button>
      </article>
    `;
  };

  const modal = document.createElement("div");
  modal.className = "reel-modal";
  modal.hidden = true;
  modal.innerHTML = `
    <div class="reel-modal-backdrop" data-reel-close></div>
    <section class="reel-modal-dialog" role="dialog" aria-modal="true" aria-label="Student review video">
      <button class="reel-modal-close" type="button" data-reel-close aria-label="Close video">×</button>
      <div class="reel-modal-video"></div>
      <a class="reel-modal-instagram" href="#" target="_blank" rel="noopener noreferrer">
        Open on Instagram
      </a>
    </section>
  `;
  document.body.appendChild(modal);

  const closeModal = () => {
    modal.hidden = true;
    (modal.querySelector(".reel-modal-video") as HTMLElement).innerHTML = "";
    document.body.classList.remove("reel-modal-open");
  };

  const openModal = (code: string, url: string, thumb: string) => {
    if (!code) {
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }
    const video = modal.querySelector(".reel-modal-video") as HTMLElement | null;
    if (!video) return;
    const poster = thumb
      ? `<img class="reel-modal-poster" src="${escapeHtml(thumb)}" alt="Reel thumbnail" decoding="async">`
      : "";
    video.innerHTML = `
      ${poster}
      <iframe
        src="https://www.instagram.com/reel/${encodeURIComponent(code)}/embed/"
        title="Instagram student review"
        loading="eager"
        allow="autoplay; encrypted-media; picture-in-picture"
        allowfullscreen>
      </iframe>
    `;
    const ig = modal.querySelector(".reel-modal-instagram") as HTMLAnchorElement | null;
    if (ig) ig.href = url;
    modal.hidden = false;
    document.body.classList.add("reel-modal-open");
    (modal.querySelector(".reel-modal-close") as HTMLElement | null)?.focus();
  };

  modal.addEventListener("click", (event) => {
    if ((event.target as Element | null)?.closest("[data-reel-close]")) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) closeModal();
  });
  mount.addEventListener("click", (event) => {
    const button = (event.target as Element | null)?.closest(".reel-watch") as HTMLElement | null;
    if (!button) return;
    openModal(button.dataset.reelCode || "", button.dataset.reelUrl || "", button.dataset.reelThumb || "");
  });

  const itemsFromApi = async () => {
    try {
      const res = await fetch(`${API}/api/reels`);
      if (!res.ok) return null;
      const data = await res.json();
      return Array.isArray(data.reels) ? data.reels : null;
    } catch {
      return null;
    }
  };

  const withUrls = (list) => (list || []).filter((item) => item && String(item.url || "").includes("instagram.com"));

  const build = async () => {
    // Prefer local reels-data (marketing source of truth) when it has Instagram URLs.
    const localWithUrls = withUrls(items);
    let list = localWithUrls;
    if (!list.length) {
      const apiItems = await itemsFromApi();
      const apiWithUrls = withUrls(apiItems);
      list = apiWithUrls.length ? apiWithUrls : items.filter(Boolean);
    }
    if (!list.length) return;
    const thumbs = await Promise.all(list.map(resolveThumb));
    const cards = list.map((item, i) => cardHtml(item, thumbs[i], i)).join("");
    mount.innerHTML = cards + cards;
    mount.setAttribute("data-ready", "1");
  };

  build();
})();
