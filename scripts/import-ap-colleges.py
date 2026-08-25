#!/usr/bin/env python3
"""Import AP engineering colleges from andhracolleges.com university lists."""
from __future__ import annotations

import json
import re
import secrets
import urllib.request
from datetime import datetime, timezone
from html import unescape
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

FILE = Path("/var/www/syncpedia/current/data/private/cybersync.json")

SOURCES = [
    ("JNTU Kakinada", "https://www.andhracolleges.com/colleges/university-wise.aspx?type=Engineering&uni=JNTUK"),
    ("JNTU Anantapur", "https://www.andhracolleges.com/colleges/university-wise.aspx?type=Engineering&uni=JNTUA"),
    ("Andhra University", "https://www.andhracolleges.com/colleges/university-wise.aspx?type=Engineering&uni=AU"),
    ("Acharya Nagarjuna University", "https://www.andhracolleges.com/colleges/university-wise.aspx?type=Engineering&uni=ANU"),
    ("Sri Venkateswara University", "https://www.andhracolleges.com/colleges/university-wise.aspx?type=Engineering&uni=SVU"),
]


def slugify(name: str) -> str:
    s = name.lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")[:80] or secrets.token_hex(4)


def fetch_names(url: str) -> list[tuple[str, str]]:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    raw = urllib.request.urlopen(req, timeout=90).read().decode("utf-8", "ignore")
    out: list[tuple[str, str]] = []
    # clgname= in href
    for m in re.finditer(r'href="([^"]*college-profile\.aspx\?[^"]+)"[^>]*>([^<]+)</a>', raw, re.I):
        href, text = m.group(1), unescape(m.group(2)).strip()
        qs = parse_qs(urlparse(href.replace("&amp;", "&")).query)
        name = unquote(qs.get("clgname", [text])[0]).strip() or text
        name = re.sub(r"\s+", " ", name)
        # city often in following span / br text — best-effort from nearby address line
        out.append((name, ""))
    # also paginated? check for page=
    pages = set(re.findall(r"[?&]page=(\d+)", raw, re.I))
    return out, pages


def fetch_all_for(uni_label: str, base_url: str) -> list[tuple[str, str, str, str]]:
    req = urllib.request.Request(base_url, headers={"User-Agent": "Mozilla/5.0"})
    raw = urllib.request.urlopen(req, timeout=90).read().decode("utf-8", "ignore")
    names = []
    for m in re.finditer(r'href="([^"]*college-profile\.aspx\?[^"]+)"[^>]*>([^<]+)</a>', raw, re.I):
        href, text = m.group(1), unescape(m.group(2)).strip()
        qs = parse_qs(urlparse(href.replace("&amp;", "&")).query)
        name = unquote(qs.get("clgname", [text])[0]).strip() or text
        name = re.sub(r"\s+", " ", name)
        if len(name) < 6:
            continue
        # try to pull district from following lines
        city = "Andhra Pradesh"
        names.append((name, city, "Andhra Pradesh", uni_label))

    # follow pager if present (page 2..7 style)
    for page in range(2, 12):
        page_url = base_url + ("&" if "?" in base_url else "?") + f"page={page}"
        try:
            req = urllib.request.Request(page_url, headers={"User-Agent": "Mozilla/5.0"})
            praw = urllib.request.urlopen(req, timeout=60).read().decode("utf-8", "ignore")
        except Exception:
            break
        before = len(names)
        for m in re.finditer(r'href="([^"]*college-profile\.aspx\?[^"]+)"[^>]*>([^<]+)</a>', praw, re.I):
            href, text = m.group(1), unescape(m.group(2)).strip()
            qs = parse_qs(urlparse(href.replace("&amp;", "&")).query)
            name = unquote(qs.get("clgname", [text])[0]).strip() or text
            name = re.sub(r"\s+", " ", name)
            if len(name) < 6:
                continue
            names.append((name, "Andhra Pradesh", "Andhra Pradesh", uni_label))
        if len(names) == before:
            break
    return names


def main() -> None:
    data = json.loads(FILE.read_text(encoding="utf-8"))
    existing_slugs = {c.get("slug") for c in data.get("colleges") or []}
    existing_names = {str(c.get("name") or "").strip().lower() for c in data.get("colleges") or []}
    now = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")

    added = 0
    for uni, url in SOURCES:
        rows = fetch_all_for(uni, url)
        print(uni, "fetched", len(rows))
        for name, city, state, university in rows:
            key = name.strip().lower()
            if key in existing_names:
                continue
            slug = slugify(name)
            base = slug
            i = 2
            while slug in existing_slugs:
                slug = f"{base}-{i}"
                i += 1
            data.setdefault("colleges", []).append(
                {
                    "id": secrets.token_hex(10),
                    "slug": slug,
                    "name": name,
                    "university": university,
                    "city": city,
                    "state": state,
                    "website": "",
                    "officialEmail": "",
                    "adminName": "",
                    "status": "VERIFIED",
                    "createdAt": now,
                    "updatedAt": now,
                }
            )
            existing_slugs.add(slug)
            existing_names.add(key)
            added += 1

    FILE.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    cols = [c for c in data["colleges"] if c.get("state") in ("Telangana", "Andhra Pradesh")]
    tg = sum(1 for c in cols if c["state"] == "Telangana")
    ap = sum(1 for c in cols if c["state"] == "Andhra Pradesh")
    print(f"added={added} total={len(data['colleges'])} tg={tg} ap={ap}")


if __name__ == "__main__":
    main()
