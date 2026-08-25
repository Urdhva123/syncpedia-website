#!/usr/bin/env python3
"""Import TG+AP engineering campuses into CyberSync from JNTUH AAC + known AP expansions."""
from __future__ import annotations

import json
import re
import secrets
import urllib.request
from datetime import datetime, timezone
from html import unescape
from pathlib import Path

FILE = Path("/var/www/syncpedia/current/data/private/cybersync.json")

DISTRICT_TO_STATE = {
    # Telangana districts (JNTUH)
    "ADILABAD": "Telangana",
    "BHADRADRI KOTHAGUDEM": "Telangana",
    "HANUMAKONDA": "Telangana",
    "HYDERABAD": "Telangana",
    "JAGTIAL": "Telangana",
    "JANGAON": "Telangana",
    "JAYASHANKAR BHUPALPALLY": "Telangana",
    "JOGULAMBA GADWAL": "Telangana",
    "KAMAREDDY": "Telangana",
    "KARIMNAGAR": "Telangana",
    "KHAMMAM": "Telangana",
    "KOMARAM BHEEM": "Telangana",
    "MAHABUBABAD": "Telangana",
    "MAHABUBNAGAR": "Telangana",
    "MANCHERIAL": "Telangana",
    "MEDAK": "Telangana",
    "MEDCHAL": "Telangana",
    "MEDCHAL MALKAJGIRI": "Telangana",
    "MULUGU": "Telangana",
    "NAGARKURNOOL": "Telangana",
    "NALGONDA": "Telangana",
    "NARAYANPET": "Telangana",
    "NIRMAL": "Telangana",
    "NIZAMABAD": "Telangana",
    "PEDDAPALLI": "Telangana",
    "RAJANNA SIRCILLA": "Telangana",
    "RANGA REDDY": "Telangana",
    "SANGAREDDY": "Telangana",
    "SIDDIPET": "Telangana",
    "SURYAPET": "Telangana",
    "VIKARABAD": "Telangana",
    "WANAPARTHY": "Telangana",
    "WARANGAL": "Telangana",
    "WARANGAL (RURAL)": "Telangana",
    "WARANGAL (URBAN)": "Telangana",
    "YADADRI BHUVANAGIRI": "Telangana",
}

ENG_HINT = re.compile(
    r"engineering|technology|technological|institute of tech|college of tech|"
    r"\biiit\b|\biit\b|\bnit\b|university.*tech|tech.*university|science and technology|"
    r"aeronautical|information technology",
    re.I,
)
SKIP_ONLY = re.compile(
    r"pharmacy|pharmaceutical|management sciences|business school|"
    r"college of pharmacy|institute of management(?! and technology)|"
    r"mba\b|mca\b|medical college|dental|nursing|agriculture|dairy|food science",
    re.I,
)

# Extra well-known AP campuses often missing from TG-only sources
AP_EXTRA = [
    ("Andhra University College of Engineering", "Visakhapatnam", "Andhra Pradesh", "Andhra University"),
    ("JNTU Kakinada College of Engineering", "Kakinada", "Andhra Pradesh", "JNTU Kakinada"),
    ("University College of Engineering Narasaraopet", "Narasaraopet", "Andhra Pradesh", "JNTU Kakinada"),
    ("JNTUA College of Engineering Anantapur", "Anantapur", "Andhra Pradesh", "JNTU Anantapur"),
    ("JNTUA College of Engineering Pulivendula", "Pulivendula", "Andhra Pradesh", "JNTU Anantapur"),
    ("JNTUA College of Engineering Kalikiri", "Kalikiri", "Andhra Pradesh", "JNTU Anantapur"),
    ("Gudlavalleru Engineering College", "Gudlavalleru", "Andhra Pradesh", "JNTU Kakinada"),
    ("Bapatla Engineering College", "Bapatla", "Andhra Pradesh", "Acharya Nagarjuna University"),
    ("Bonam Venkata Chalamayya Engineering College", "Odalarevu", "Andhra Pradesh", "JNTU Kakinada"),
    ("DNR College of Engineering and Technology", "Bhimavaram", "Andhra Pradesh", "JNTU Kakinada"),
    ("Vishnu Institute of Technology", "Bhimavaram", "Andhra Pradesh", "JNTU Kakinada"),
    ("Sasi Institute of Technology and Engineering", "Tadepalligudem", "Andhra Pradesh", "JNTU Kakinada"),
    ("Prasad V. Potluri Siddhartha Institute of Technology", "Vijayawada", "Andhra Pradesh", "JNTU Kakinada"),
    ("VR Siddhartha Engineering College", "Vijayawada", "Andhra Pradesh", "JNTU Kakinada"),
    ("Koneru Lakshmaiah Education Foundation", "Vaddeswaram", "Andhra Pradesh", "KL University"),
    ("VIT-AP University", "Amaravati", "Andhra Pradesh", "VIT-AP"),
    ("SRM University AP", "Amaravati", "Andhra Pradesh", "SRM University AP"),
    ("IIIT Sri City", "Sri City", "Andhra Pradesh", "IIIT Sri City"),
    ("IIT Tirupati", "Tirupati", "Andhra Pradesh", "IIT Tirupati"),
    ("NIT Andhra Pradesh", "Tadepalligudem", "Andhra Pradesh", "NIT AP"),
    ("Sri Venkateswara University College of Engineering", "Tirupati", "Andhra Pradesh", "SV University"),
    ("G. Narayanamma Institute of Technology and Science for Women", "Hyderabad", "Telangana", "JNTU Hyderabad"),
    ("MVSR Engineering College", "Hyderabad", "Telangana", "Osmania University"),
    ("Bhoj Reddy Engineering College for Women", "Hyderabad", "Telangana", "JNTU Hyderabad"),
    ("IIT Hyderabad", "Hyderabad", "Telangana", "IIT Hyderabad"),
    ("NIT Warangal", "Warangal", "Telangana", "NIT Warangal"),
    ("BITS Pilani Hyderabad Campus", "Hyderabad", "Telangana", "BITS Pilani"),
    ("Malla Reddy Engineering College for Women", "Hyderabad", "Telangana", "JNTU Hyderabad"),
    ("Malla Reddy University", "Hyderabad", "Telangana", "Malla Reddy University"),
    ("Sreenidhi University", "Hyderabad", "Telangana", "Sreenidhi University"),
    ("Gurunanak University", "Hyderabad", "Telangana", "Gurunanak University"),
    ("MNR University", "Sangareddy", "Telangana", "MNR University"),
    ("Government Engineering College Kosgi", "Kosgi", "Telangana", "JNTU Hyderabad"),
    ("AVN Institute of Engineering and Technology", "Hyderabad", "Telangana", "JNTU Hyderabad"),
    ("Anubose Institute of Technology", "Kothagudem", "Telangana", "JNTU Hyderabad"),
    ("Arkay College of Engineering and Technology", "Nizamabad", "Telangana", "JNTU Hyderabad"),
    ("Nalla Narasimha Reddy Education Society's Group of Institutions", "Hyderabad", "Telangana", "JNTU Hyderabad"),
    ("Swami Ramananda Tirtha Institute of Science and Technology", "Nalgonda", "Telangana", "JNTU Hyderabad"),
    ("Kshatriya College of Engineering", "Nizamabad", "Telangana", "JNTU Hyderabad"),
    ("Khader Memorial College of Engineering and Technology", "Nalgonda", "Telangana", "JNTU Hyderabad"),
    ("Ganapathy Engineering College", "Warangal", "Telangana", "JNTU Hyderabad"),
    ("Mother Theressa College of Engineering and Technology", "Peddapalli", "Telangana", "JNTU Hyderabad"),
    ("Mumtaz College of Engineering and Technology", "Hyderabad", "Telangana", "Osmania University"),
]


def slugify(name: str) -> str:
    s = name.lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")[:80] or secrets.token_hex(4)


def title_case_name(name: str) -> str:
    name = re.sub(r"\s+", " ", unescape(name)).strip()
    name = re.sub(r"\(Autonomous\)+", "", name, flags=re.I).strip()
    # Keep ALLCAPS acronyms light-touch
    if name.isupper() and len(name) > 8:
        small = {"of", "and", "for", "the", "in", "&"}
        parts = []
        for w in name.split(" "):
            lw = w.lower()
            if lw in small:
                parts.append(lw)
            elif w.isalpha() and len(w) <= 4 and w.isupper():
                parts.append(w)
            else:
                parts.append(w[:1].upper() + w[1:].lower() if w else w)
        name = " ".join(parts)
        name = name[0].upper() + name[1:] if name else name
    return name


def is_engineering_campus(name: str) -> bool:
    if SKIP_ONLY.search(name) and not ENG_HINT.search(name):
        return False
    if SKIP_ONLY.search(name) and re.search(r"pharmacy|pharmaceutical|medical|dental|nursing", name, re.I):
        # pharmacy-only campuses
        if not re.search(r"engineering|technology(?!.*pharmacy)", name, re.I):
            return False
    return bool(ENG_HINT.search(name))


def fetch_jntuh() -> list[tuple[str, str, str, str]]:
    url = "http://jntuhaac.in/Public/oldcolleges"
    raw = urllib.request.urlopen(url, timeout=90).read().decode("utf-8", "ignore")
    rows = re.findall(
        r"<tr[^>]*>\s*<td[^>]*>\s*(\d+)\s*</td>\s*<td[^>]*>\s*([^<]*)</td>\s*"
        r"<td[^>]*>\s*(?:<a[^>]*>)?([^<]+)(?:</a>)?\s*</td>\s*<td[^>]*>\s*([^<]+)</td>",
        raw,
        re.I | re.S,
    )
    out: list[tuple[str, str, str, str]] = []
    for _sno, _code, name, district in rows:
        name = title_case_name(name)
        district = re.sub(r"\s+", " ", unescape(district)).strip()
        if not name or not is_engineering_campus(name):
            continue
        state = DISTRICT_TO_STATE.get(district.upper(), "Telangana")
        city = (
            district.upper()
            .replace("(RURAL)", "")
            .replace("(URBAN)", "")
            .replace("MEDCHAL MALKAJGIRI", "Medchal")
            .title()
            .strip()
        )
        out.append((name, city or "Hyderabad", state, "JNTU Hyderabad"))
    return out


def main() -> None:
    data = json.loads(FILE.read_text(encoding="utf-8"))
    existing_slugs = {c.get("slug") for c in data.get("colleges") or []}
    existing_names = {str(c.get("name") or "").strip().lower() for c in data.get("colleges") or []}
    now = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")

    imported = fetch_jntuh()
    print(f"jntuh_engineering={len(imported)}")
    candidates = imported + AP_EXTRA

    # Also keep everything already in seed script path if present on disk
    seed_path = Path("/var/www/syncpedia/current/scripts/seed-cybersync-colleges.py")
    if seed_path.exists():
        txt = seed_path.read_text(encoding="utf-8", errors="ignore")
        for m in re.finditer(
            r'\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"(Telangana|Andhra Pradesh)"\s*,\s*"([^"]+)"\s*\)',
            txt,
        ):
            candidates.append((m.group(1), m.group(2), m.group(3), m.group(4)))

    added = 0
    for name, city, state, university in candidates:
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
