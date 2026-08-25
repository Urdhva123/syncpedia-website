#!/usr/bin/env python3
"""Rename/add aliases for well-known TG+AP campuses so Find college search works."""
from __future__ import annotations

import json
from pathlib import Path

FILE = Path("/var/www/syncpedia/current/data/private/cybersync.json")

# (match substring in current name lower, official name, city, state, university, aliases)
UPDATES = [
    (
        "gudlavalleru",
        "Seshadri Rao Gudlavalleru Engineering College",
        "Gudlavalleru",
        "Andhra Pradesh",
        "JNTU Kakinada",
        [
            "SR Gudlavalleru Engineering College",
            "SRGEC",
            "GEC Gudlavalleru",
            "Gudlavalleru Engineering College",
            "Seshadri Rao Knowledge Village",
        ],
    ),
    (
        "gokaraju rangaraju",
        "GRIET — Gokaraju Rangaraju Institute of Engineering and Technology",
        "Hyderabad",
        "Telangana",
        "JNTU Hyderabad",
        ["GRIET", "Gokaraju Rangaraju"],
    ),
    (
        "chaitanya bharathi",
        "CBIT — Chaitanya Bharathi Institute of Technology",
        "Hyderabad",
        "Telangana",
        "Osmania University",
        ["CBIT", "Chaitanya Bharathi"],
    ),
    (
        "vnr vignana",
        "VNR Vignana Jyothi Institute of Engineering and Technology",
        "Hyderabad",
        "Telangana",
        "JNTU Hyderabad",
        ["VNR VJIET", "VJIET", "VNR"],
    ),
    (
        "koneru lakshmaiah",
        "KL University — Vijayawada (Koneru Lakshmaiah Education Foundation)",
        "Vaddeswaram",
        "Andhra Pradesh",
        "KL University",
        ["KL University", "KLEF", "KL University Vijayawada", "Koneru Lakshmaiah"],
    ),
    (
        "sr university",
        "SR University Warangal",
        "Warangal",
        "Telangana",
        "SR University",
        ["SRU", "SR University", "S R University"],
    ),
    (
        "vasavi college of engineering",
        "Vasavi College of Engineering",
        "Hyderabad",
        "Telangana",
        "Osmania University",
        ["Vasavi", "VCE Hyderabad"],
    ),
    (
        "sreenidhi institute",
        "Sreenidhi Institute of Science and Technology",
        "Hyderabad",
        "Telangana",
        "JNTU Hyderabad",
        ["SNIST", "Sreenidhi"],
    ),
    (
        "malla reddy engineering college",
        "Malla Reddy Engineering College",
        "Hyderabad",
        "Telangana",
        "JNTU Hyderabad",
        ["MREC", "Malla Reddy"],
    ),
    (
        "raghu engineering",
        "Raghu Engineering College",
        "Visakhapatnam",
        "Andhra Pradesh",
        "JNTU Kakinada",
        ["REC Vizag", "Raghu"],
    ),
    (
        "gmr institute",
        "GMR Institute of Technology",
        "Rajam",
        "Andhra Pradesh",
        "JNTU Kakinada",
        ["GMRIT", "GMR University"],
    ),
    (
        "mvgr college",
        "MVGR College of Engineering",
        "Vizianagaram",
        "Andhra Pradesh",
        "JNTU Kakinada",
        ["MVGR"],
    ),
]

# Always ensure these exist even if no prior match
ENSURE = [
    (
        "Seshadri Rao Gudlavalleru Engineering College",
        "Gudlavalleru",
        "Andhra Pradesh",
        "JNTU Kakinada",
        [
            "SR Gudlavalleru Engineering College",
            "SRGEC",
            "GEC Gudlavalleru",
            "Gudlavalleru Engineering College",
        ],
    ),
]


def slugify(name: str) -> str:
    import re

    s = name.lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")[:80]


def main() -> None:
    import secrets
    from datetime import datetime, timezone

    data = json.loads(FILE.read_text(encoding="utf-8"))
    colleges = data.setdefault("colleges", [])
    now = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    updated = 0
    added = 0

    for needle, name, city, state, university, aliases in UPDATES:
        found = None
        for c in colleges:
            if needle in str(c.get("name") or "").lower():
                found = c
                break
        if not found:
            continue
        found["name"] = name
        found["city"] = city
        found["state"] = state
        found["university"] = university
        prev = found.get("aliases") if isinstance(found.get("aliases"), list) else []
        found["aliases"] = sorted({*prev, *aliases, name})
        found["updatedAt"] = now
        updated += 1

    existing_names = {str(c.get("name") or "").strip().lower() for c in colleges}
    existing_slugs = {c.get("slug") for c in colleges}
    for name, city, state, university, aliases in ENSURE:
        if name.strip().lower() in existing_names:
            # still merge aliases onto matching / gudlavalleru row
            for c in colleges:
                if "gudlavalleru" in str(c.get("name") or "").lower() or name.lower() == str(c.get("name") or "").lower():
                    prev = c.get("aliases") if isinstance(c.get("aliases"), list) else []
                    c["aliases"] = sorted({*prev, *aliases, name})
                    c["name"] = name
                    c["updatedAt"] = now
                    break
            continue
        # also skip if gudlavalleru already exists under another title
        g = next((c for c in colleges if "gudlavalleru" in str(c.get("name") or "").lower()), None)
        if g:
            g["name"] = name
            g["city"] = city
            g["state"] = state
            g["university"] = university
            prev = g.get("aliases") if isinstance(g.get("aliases"), list) else []
            g["aliases"] = sorted({*prev, *aliases, name})
            g["updatedAt"] = now
            updated += 1
            continue
        slug = slugify(name)
        base = slug
        i = 2
        while slug in existing_slugs:
            slug = f"{base}-{i}"
            i += 1
        colleges.append(
            {
                "id": secrets.token_hex(10),
                "slug": slug,
                "name": name,
                "university": university,
                "city": city,
                "state": state,
                "website": "https://www.gecgudlavalleru.ac.in",
                "officialEmail": "",
                "adminName": "",
                "status": "VERIFIED",
                "aliases": aliases,
                "createdAt": now,
                "updatedAt": now,
            }
        )
        existing_slugs.add(slug)
        existing_names.add(name.lower())
        added += 1

    FILE.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"updated={updated} added={added} total={len(colleges)}")
    g = [c for c in colleges if "gudlavalleru" in c["name"].lower() or any("gudlavalleru" in str(a).lower() for a in (c.get("aliases") or []))]
    for c in g:
        print(" ->", c["name"], c.get("aliases"))


if __name__ == "__main__":
    main()
