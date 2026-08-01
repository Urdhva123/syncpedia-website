#!/usr/bin/env python3
"""Build a broad, image-led Syncpedia newsroom from public RSS headlines."""

from __future__ import annotations

import hashlib
import html
import json
import re
import textwrap
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
BLOGS_DIR = ROOT / "blogs"
NEWS_IMAGE_DIR = ROOT / "assets" / "news"

CATEGORIES = [
    ("Artificial Intelligence", "artificial intelligence technology", "orange", "#ff662a", "#ffb38f"),
    ("Technology", "technology innovation", "blue", "#58a5ef", "#b9dcff"),
    ("Science", "science discovery research", "green", "#2ebb5e", "#b9efca"),
    ("Cybersecurity", "cybersecurity privacy security", "brown", "#4b1a11", "#d7aaa0"),
    ("Business", "business economy startups", "pink", "#f25471", "#ffc4cf"),
    ("Health", "health medicine research", "green", "#138f55", "#b9efca"),
    ("Space", "space NASA astronomy", "blue", "#3655a5", "#aebef4"),
    ("Climate", "climate environment energy", "orange", "#ef7d32", "#ffd1a8"),
]

TOPIC_CONTEXT = {
    "Artificial Intelligence": (
        "AI systems are moving quickly from experiments into products, workplaces, and public policy.",
        ["product releases and independent testing", "new safety and copyright rules", "how people actually use the tools"],
    ),
    "Technology": (
        "New hardware, software, and internet platforms can reshape how people work and communicate.",
        ["availability and real-world performance", "pricing, compatibility, and accessibility", "privacy and long-term support"],
    ),
    "Science": (
        "Scientific headlines matter most when evidence is replicated, reviewed, and placed in context.",
        ["peer review and follow-up studies", "the size and limits of the evidence", "practical applications beyond the lab"],
    ),
    "Cybersecurity": (
        "Security developments affect personal data, businesses, critical infrastructure, and everyday online trust.",
        ["confirmed scope and affected systems", "patches and defensive guidance", "regulatory or legal consequences"],
    ),
    "Business": (
        "Business news often reveals shifts in jobs, investment, consumer demand, and the direction of major industries.",
        ["revenue and adoption beyond announcements", "effects on workers and customers", "competition and regulatory response"],
    ),
    "Health": (
        "Health reporting needs careful context because early findings do not always translate directly into patient care.",
        ["study design and participant size", "clinical review and replication", "guidance from qualified health authorities"],
    ),
    "Space": (
        "Space missions combine long-term research, engineering risk, commercial investment, and international cooperation.",
        ["mission milestones and launch windows", "instrument data and scientific findings", "cost, safety, and schedule changes"],
    ),
    "Climate": (
        "Climate and energy stories connect scientific evidence with infrastructure, policy, and household decisions.",
        ["measured outcomes rather than pledges", "cost and speed of implementation", "local effects on people and ecosystems"],
    ),
}


def fetch_feed(query: str) -> bytes:
    params = urllib.parse.urlencode({"q": query, "hl": "en-US", "gl": "US", "ceid": "US:en"})
    url = f"https://news.google.com/rss/search?{params}"
    request = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (compatible; SyncpediaNewsroom/1.0)"},
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read()


def clean_text(value: str | None) -> str:
    value = re.sub(r"<[^>]+>", " ", value or "")
    return re.sub(r"\s+", " ", html.unescape(value)).strip()


def split_publisher(title: str, fallback: str) -> tuple[str, str]:
    parts = re.split(r"\s[-–—]\s", title)
    if len(parts) > 1 and 1 < len(parts[-1]) < 70:
        return " - ".join(parts[:-1]).strip(), parts[-1].strip()
    return title.strip(), fallback


def slugify(title: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    return slug[:78].rstrip("-")


def format_date(raw: str) -> tuple[str, str]:
    try:
        date = parsedate_to_datetime(raw)
        if date.tzinfo is None:
            date = date.replace(tzinfo=timezone.utc)
    except (TypeError, ValueError):
        date = datetime.now(timezone.utc)
    return date.strftime("%d %b %Y"), date.date().isoformat()


def build_summary(title: str, topic: str) -> str:
    text = f"{title}: a concise Syncpedia briefing with context, why it matters, and what to watch next in {topic.lower()}."
    return text if len(text) <= 158 else text[:155].rstrip() + "..."


def build_body(item: dict[str, object]) -> str:
    topic = str(item["topic"])
    title = html.escape(str(item["title"]))
    publisher = html.escape(str(item["publisher"]))
    context, watch = TOPIC_CONTEXT[topic]
    watch_items = "\n".join(f"  <li>{html.escape(point)}</li>" for point in watch)
    return f"""<p class="lede"><strong>In brief:</strong> {title}</p>
<p>This story is part of Syncpedia’s broader informative newsroom, covering AI, technology, science, business, health, space, security, and the environment.</p>
<h2>What the headline tells us</h2>
<p>Public coverage from <em>{publisher}</em> has brought this development into focus. The headline signals a change worth following, while the confirmed details and longer-term effects may continue to evolve.</p>
<h2>Why it matters</h2>
<p>{html.escape(context)}</p>
<h2>What to watch next</h2>
<ul>
{watch_items}
</ul>
<h2>Read the context without leaving Syncpedia</h2>
<p>We turn fast-moving headlines into short, readable context so you can understand the signal without opening a chain of external tabs. Continue with more <a href="../blogs.html">informative news</a> or explore <a href="../courses.html">Syncpedia courses</a>.</p>
<p class="blog-note">Source note: Inspired by a public headline reported by {publisher} and surfaced through Google News. This page contains original Syncpedia context, not a republished third-party article.</p>"""


def make_cover(item: dict[str, object]) -> None:
    slug = str(item["slug"])
    title = str(item["title"])
    topic = str(item["topic"])
    primary = str(item["primary"])
    secondary = str(item["secondary"])
    digest = hashlib.sha256(title.encode()).hexdigest()
    circles = []
    for index in range(5):
        x = 70 + int(digest[index * 2 : index * 2 + 2], 16) % 1060
        y = 55 + int(digest[index * 2 + 10 : index * 2 + 12], 16) % 430
        radius = 35 + int(digest[index * 2 + 20 : index * 2 + 22], 16) % 100
        circles.append(
            f'<circle cx="{x}" cy="{y}" r="{radius}" fill="{secondary}" opacity=".32"/>'
        )
    words = textwrap.wrap(title, width=34)[:3]
    title_lines = "".join(
        f'<text x="64" y="{245 + index * 62}" font-family="Arial, sans-serif" '
        f'font-size="48" font-weight="700" fill="#1e1e1e">{html.escape(line)}</text>'
        for index, line in enumerate(words)
    )
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" rx="36" fill="#f8f6f1"/>
  <path d="M0 0h760L625 630H0z" fill="{primary}" opacity=".16"/>
  {''.join(circles)}
  <path d="M930 70l170 36-34 170-170-36z" fill="{primary}"/>
  <path d="M970 115l82 17-17 82-82-17z" fill="#fff" opacity=".78"/>
  <text x="64" y="95" font-family="Arial, sans-serif" font-size="24" font-weight="700" fill="{primary}">SYNCPEDIA NEWSROOM</text>
  <text x="64" y="145" font-family="Arial, sans-serif" font-size="24" fill="#55514c">{html.escape(topic.upper())}</text>
  {title_lines}
  <text x="64" y="575" font-family="Arial, sans-serif" font-size="22" fill="#55514c">Context. Clarity. No click-away reading.</text>
</svg>"""
    (NEWS_IMAGE_DIR / f"{slug}.svg").write_text(svg)


def extract_block(page: str, tag: str, class_name: str) -> str:
    pattern = rf'<{tag} class="{re.escape(class_name)}".*?</{tag}>'
    match = re.search(pattern, page, re.DOTALL)
    if not match:
        raise RuntimeError(f"Could not find {tag}.{class_name}")
    return match.group(0)


def build_listing(items: list[dict[str, object]], header: str, footer: str) -> str:
    cards = []
    for item in items:
        cards.append(
            f"""        <article class="blog-card reveal">
          <a class="blog-card-image" href="blogs/{item['slug']}.html">
            <img src="assets/news/{item['slug']}.svg" alt="" loading="lazy">
          </a>
          <div class="blog-card-content">
            <div class="blog-card-meta"><span class="blog-tag {item['color']}">{html.escape(str(item['topic']))}</span><time datetime="{item['iso_date']}">{item['date']}</time></div>
            <h3><a href="blogs/{item['slug']}.html">{html.escape(str(item['title']))}</a></h3>
            <p>{html.escape(str(item['summary']))}</p>
            <div class="blog-card-foot"><span>{item['read_minutes']} min read</span><a href="blogs/{item['slug']}.html">Read on Syncpedia →</a></div>
          </div>
        </article>"""
        )
    cards_html = "\n".join(cards)
    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AI, Technology &amp; Informative News — Syncpedia</title>
  <meta name="description" content="Read concise news briefings on artificial intelligence, technology, science, cybersecurity, business, health, space, and climate—all on Syncpedia.">
  <meta name="keywords" content="AI news, technology news, science news, cybersecurity news, business news, health research, space news, climate news">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="blogs.html">
  <meta property="og:title" content="AI, Technology & Informative News — Syncpedia">
  <meta property="og:description" content="Useful context across AI, technology, science, security, business, health, space, and climate.">
  <meta property="og:type" content="website">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fustat:wght@400;500;600;700;800&family=Just+Me+Again+Down+Here&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/styles.css">
  <script type="application/ld+json">{{
    "@context": "https://schema.org",
    "@type": "Blog",
    "name": "Syncpedia Newsroom",
    "description": "AI, technology, science, business, health, space, security, and climate briefings.",
    "url": "blogs.html",
    "publisher": {{"@type": "Organization", "name": "Syncpedia"}}
  }}</script>
</head>
<body class="blogs-page">
{header}
  <main>
    <section class="blog-hero cream-section">
      <div class="blog-hero-copy reveal">
        <p class="script-label"><img class="label-star-img" src="assets/doodle-star.png" alt=""> Newsroom</p>
        <h1>AI and informative news, all in one place</h1>
        <p class="lead">Useful context across technology, science, business, health, space, security, and climate—with an image for every story and no click-away reading.</p>
        <div class="blog-source-pills" aria-label="Story topics">
          <span>Artificial Intelligence</span><span>Technology</span><span>Science</span><span>Cybersecurity</span><span>Business</span><span>Health</span><span>Space</span><span>Climate</span>
        </div>
      </div>
    </section>
    <section class="section blog-listing">
      <div class="section-heading reveal">
        <p class="script-label">Latest briefings</p>
        <h2>Important stories, explained clearly</h2>
        <p>Broad, useful reporting distilled into original Syncpedia context.</p>
      </div>
      <div class="blog-grid">
{cards_html}
      </div>
    </section>
    <section class="section blog-cta-band angled-yellow">
      <div class="blog-cta-inner reveal">
        <p class="script-label dark-script">Keep exploring</p>
        <h2>Turn information into useful skills.</h2>
        <p>Follow the news, understand the context, then build what comes next.</p>
        <a class="button button-dark" href="courses.html">Browse Courses</a>
      </div>
    </section>
  </main>
{footer}
</body>
</html>
"""


def build_article(
    item: dict[str, object],
    related: list[dict[str, object]],
    header: str,
    footer: str,
) -> str:
    related_html = "\n".join(
        f"""        <a class="blog-related-item" href="{other['slug']}.html">
          <img src="../assets/news/{other['slug']}.svg" alt="" loading="lazy">
          <span class="blog-tag {other['color']}">{html.escape(str(other['topic']))}</span>
          <strong>{html.escape(str(other['title']))}</strong>
        </a>"""
        for other in related
    )
    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{html.escape(str(item['title']))} — Syncpedia Newsroom</title>
  <meta name="description" content="{html.escape(str(item['summary']), quote=True)}">
  <meta name="keywords" content="{html.escape(str(item['topic']))}, informative news, Syncpedia newsroom">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="{item['slug']}.html">
  <meta property="og:title" content="{html.escape(str(item['title']), quote=True)}">
  <meta property="og:description" content="{html.escape(str(item['summary']), quote=True)}">
  <meta property="og:type" content="article">
  <meta property="og:image" content="../assets/news/{item['slug']}.svg">
  <meta property="article:published_time" content="{item['iso_date']}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fustat:wght@400;500;600;700;800&family=Just+Me+Again+Down+Here&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../css/styles.css">
  <script type="application/ld+json">{{
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "headline": {json.dumps(item['title'])},
    "datePublished": "{item['iso_date']}",
    "image": "../assets/news/{item['slug']}.svg",
    "author": {{"@type": "Organization", "name": "Syncpedia"}},
    "publisher": {{"@type": "Organization", "name": "Syncpedia"}},
    "description": {json.dumps(item['summary'])}
  }}</script>
</head>
<body class="blog-article-page">
{header}
  <main class="blog-article">
    <article class="blog-article-inner">
      <p class="script-label"><a href="../blogs.html">← Newsroom</a></p>
      <div class="blog-card-meta"><span class="blog-tag {item['color']}">{html.escape(str(item['topic']))}</span><time datetime="{item['iso_date']}">{item['date']}</time><span>{item['read_minutes']} min read</span></div>
      <h1>{html.escape(str(item['title']))}</h1>
      <p class="blog-byline">Syncpedia editorial · Headline source: {html.escape(str(item['publisher']))} · Reading stays on Syncpedia</p>
      <img class="blog-article-cover" src="../assets/news/{item['slug']}.svg" alt="{html.escape(str(item['topic']))} news cover">
      <div class="blog-body">
        {item['body']}
      </div>
      <div class="blog-next-actions">
        <a class="button button-orange" href="../blogs.html">More informative news</a>
        <a class="button button-dark" href="../courses.html">Explore courses</a>
      </div>
    </article>
    <aside class="blog-related">
      <h2>Keep reading here</h2>
      <p>More broad Syncpedia briefings—no external redirects.</p>
      <div class="blog-related-list">
{related_html}
      </div>
    </aside>
  </main>
{footer}
</body>
</html>
"""


def main() -> None:
    NEWS_IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    BLOGS_DIR.mkdir(parents=True, exist_ok=True)

    listing_template = (ROOT / "blogs.html").read_text()
    listing_header = extract_block(listing_template, "header", "site-header")
    listing_footer = extract_block(listing_template, "footer", "site-footer")

    article_template_path = next(BLOGS_DIR.glob("*.html"))
    article_template = article_template_path.read_text()
    article_header = extract_block(article_template, "header", "site-header")
    article_footer = extract_block(article_template, "footer", "site-footer")

    items: list[dict[str, object]] = []
    seen: set[str] = set()
    for topic, query, color, primary, secondary in CATEGORIES:
        root = ET.fromstring(fetch_feed(query))
        added = 0
        for node in root.findall("./channel/item"):
            raw_title = clean_text(node.findtext("title"))
            title, publisher = split_publisher(raw_title, "News source")
            key = re.sub(r"\W+", "", title.lower())
            if not title or key in seen:
                continue
            seen.add(key)
            display_date, iso_date = format_date(clean_text(node.findtext("pubDate")))
            slug = slugify(title)
            item: dict[str, object] = {
                "id": len(items) + 1,
                "slug": slug,
                "title": title,
                "topic": topic,
                "color": color,
                "primary": primary,
                "secondary": secondary,
                "source": "Google News",
                "publisher": publisher,
                "date": display_date,
                "iso_date": iso_date,
                "summary": build_summary(title, topic),
                "read_minutes": 4 + int(hashlib.md5(title.encode()).hexdigest(), 16) % 3,
            }
            item["body"] = build_body(item)
            items.append(item)
            added += 1
            if added == 3:
                break

    for old in BLOGS_DIR.glob("*.html"):
        old.unlink()
    for old in NEWS_IMAGE_DIR.glob("*.svg"):
        old.unlink()

    for item in items:
        make_cover(item)

    public_items = [
        {key: value for key, value in item.items() if key not in {"primary", "secondary"}}
        for item in items
    ]
    (ROOT / "data" / "blogs.json").write_text(
        json.dumps(public_items, indent=2, ensure_ascii=False)
    )
    (ROOT / "data" / "news-raw.json").write_text(
        json.dumps(public_items, indent=2, ensure_ascii=False)
    )
    (ROOT / "blogs.html").write_text(build_listing(items, listing_header, listing_footer))

    for index, item in enumerate(items):
        related = [items[(index + offset) % len(items)] for offset in (1, 2, 3)]
        page = build_article(item, related, article_header, article_footer)
        (BLOGS_DIR / f"{item['slug']}.html").write_text(page)

    print(f"Generated {len(items)} broad news articles with {len(items)} local cover images.")


if __name__ == "__main__":
    main()
