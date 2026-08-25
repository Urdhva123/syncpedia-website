#!/usr/bin/env python3
"""Add Telangana + Andhra Pradesh government / university engineering colleges for CyberSync apply search."""
from __future__ import annotations

import json
import re
import secrets
from datetime import datetime, timezone
from pathlib import Path

FILE = Path("/var/www/syncpedia/current/data/private/cybersync.json")

# Public / government / university engineering campuses (TG + AP)
GOVT_COLLEGES = [
    # Telangana — university / government engineering
    ("JNTUH College of Engineering Hyderabad", "Hyderabad", "Telangana", "JNTU Hyderabad", ["jntuh ceh", "jntuh hyderabad"]),
    ("JNTUH College of Engineering Jagtial", "Jagtial", "Telangana", "JNTU Hyderabad", ["jntuh jagtial"]),
    ("JNTUH College of Engineering Manthani", "Manthani", "Telangana", "JNTU Hyderabad", ["jntuh manthani"]),
    ("JNTUH College of Engineering Sultanpur", "Sultanpur", "Telangana", "JNTU Hyderabad", ["jntuh sultanpur"]),
    ("Osmania University College of Engineering", "Hyderabad", "Telangana", "Osmania University", ["ouce", "ou college of engineering"]),
    ("University College of Engineering, Osmania University", "Hyderabad", "Telangana", "Osmania University", ["uce ou"]),
    ("Kakatiya University College of Engineering and Technology", "Warangal", "Telangana", "Kakatiya University", ["kucet"]),
    ("Government Engineering College Kosgi", "Kosgi", "Telangana", "JNTU Hyderabad", ["gec kosgi", "govt engineering kosgi"]),
    ("Government Engineering College Yadadri", "Yadadri", "Telangana", "JNTU Hyderabad", ["gec yadadri"]),
    ("Government Engineering College Raikal", "Raikal", "Telangana", "JNTU Hyderabad", ["gec raikal"]),
    ("Government Engineering College Nagarkurnool", "Nagarkurnool", "Telangana", "JNTU Hyderabad", ["gec nagarkurnool"]),
    ("Government Engineering College Wanaparthy", "Wanaparthy", "Telangana", "JNTU Hyderabad", ["gec wanaparthy"]),
    ("Government Engineering College Mahabubabad", "Mahabubabad", "Telangana", "JNTU Hyderabad", ["gec mahabubabad"]),
    ("Government Engineering College Kothagudem", "Kothagudem", "Telangana", "JNTU Hyderabad", ["gec kothagudem"]),
    ("Government Engineering College Paloncha", "Paloncha", "Telangana", "JNTU Hyderabad", ["gec paloncha"]),
    ("Government Engineering College Nizamabad", "Nizamabad", "Telangana", "JNTU Hyderabad", ["gec nizamabad"]),
    ("Government Engineering College Karimnagar", "Karimnagar", "Telangana", "JNTU Hyderabad", ["gec karimnagar"]),
    ("Government Engineering College Adilabad", "Adilabad", "Telangana", "JNTU Hyderabad", ["gec adilabad"]),
    ("Government Engineering College Nirmal", "Nirmal", "Telangana", "JNTU Hyderabad", ["gec nirmal"]),
    ("Government Engineering College Kamareddy", "Kamareddy", "Telangana", "JNTU Hyderabad", ["gec kamareddy"]),
    ("Government Engineering College Siddipet", "Siddipet", "Telangana", "JNTU Hyderabad", ["gec siddipet"]),
    ("Government Engineering College Medak", "Medak", "Telangana", "JNTU Hyderabad", ["gec medak"]),
    ("Government Engineering College Sangareddy", "Sangareddy", "Telangana", "JNTU Hyderabad", ["gec sangareddy"]),
    ("Government Engineering College Vikarabad", "Vikarabad", "Telangana", "JNTU Hyderabad", ["gec vikarabad"]),
    ("Government Engineering College Mahbubnagar", "Mahbubnagar", "Telangana", "JNTU Hyderabad", ["gec mahbubnagar"]),
    ("Government Engineering College Gadwal", "Gadwal", "Telangana", "JNTU Hyderabad", ["gec gadwal"]),
    ("Government Engineering College Narayanpet", "Narayanpet", "Telangana", "JNTU Hyderabad", ["gec narayanpet"]),
    ("Government Engineering College Jogulamba Gadwal", "Jogulamba Gadwal", "Telangana", "JNTU Hyderabad", ["gec jogulamba"]),
    ("Government Engineering College Suryapet", "Suryapet", "Telangana", "JNTU Hyderabad", ["gec suryapet"]),
    ("Government Engineering College Nalgonda", "Nalgonda", "Telangana", "JNTU Hyderabad", ["gec nalgonda"]),
    ("Government Engineering College Bhongir", "Bhongir", "Telangana", "JNTU Hyderabad", ["gec bhongir"]),
    ("Government Engineering College Jangaon", "Jangaon", "Telangana", "JNTU Hyderabad", ["gec jangaon"]),
    ("Government Engineering College Warangal", "Warangal", "Telangana", "JNTU Hyderabad", ["gec warangal"]),
    ("Government Engineering College Hanamkonda", "Hanamkonda", "Telangana", "JNTU Hyderabad", ["gec hanamkonda"]),
    ("Government Engineering College Khammam", "Khammam", "Telangana", "JNTU Hyderabad", ["gec khammam"]),
    ("Government Engineering College Bhadradri Kothagudem", "Bhadradri Kothagudem", "Telangana", "JNTU Hyderabad", ["gec bhadradri"]),
    ("Government Polytechnic College Hyderabad", "Hyderabad", "Telangana", "SBTET Telangana", ["gpt hyderabad"]),
    ("Jawaharlal Nehru Architecture and Fine Arts University", "Hyderabad", "Telangana", "JNAFAU", ["jnafau"]),
    ("RGUKT Basar", "Basar", "Telangana", "RGUKT", ["rgukt basar", "iiit basar"]),
    # Andhra Pradesh — university / government engineering
    ("Andhra University College of Engineering", "Visakhapatnam", "Andhra Pradesh", "Andhra University", ["auce", "au college of engineering"]),
    ("JNTU Kakinada College of Engineering", "Kakinada", "Andhra Pradesh", "JNTU Kakinada", ["jntuk ce", "ucek"]),
    ("JNTUA College of Engineering Anantapur", "Anantapur", "Andhra Pradesh", "JNTU Anantapur", ["jntua cea"]),
    ("JNTUA College of Engineering Kalikiri", "Kalikiri", "Andhra Pradesh", "JNTU Anantapur", ["jntua kalikiri"]),
    ("JNTUA College of Engineering Pulivendula", "Pulivendula", "Andhra Pradesh", "JNTU Anantapur", ["jntua pulivendula"]),
    ("Government College of Engineering Anantapur", "Anantapur", "Andhra Pradesh", "JNTU Anantapur", ["gce anantapur"]),
    ("Government College of Engineering Kadapa", "Kadapa", "Andhra Pradesh", "JNTU Anantapur", ["gce kadapa", "gce cuddapah"]),
    ("Government College of Engineering Kurnool", "Kurnool", "Andhra Pradesh", "JNTU Anantapur", ["gce kurnool"]),
    ("Government College of Engineering Nellore", "Nellore", "Andhra Pradesh", "JNTU Anantapur", ["gce nellore"]),
    ("Government College of Engineering Tirupati", "Tirupati", "Andhra Pradesh", "JNTU Anantapur", ["gce tirupati"]),
    ("Government College of Engineering Chittoor", "Chittoor", "Andhra Pradesh", "JNTU Anantapur", ["gce chittoor"]),
    ("Government College of Engineering Vizianagaram", "Vizianagaram", "Andhra Pradesh", "JNTU Kakinada", ["gce vizianagaram"]),
    ("Government College of Engineering Srikakulam", "Srikakulam", "Andhra Pradesh", "JNTU Kakinada", ["gce srikakulam"]),
    ("Government College of Engineering Visakhapatnam", "Visakhapatnam", "Andhra Pradesh", "Andhra University", ["gce vizag"]),
    ("Government College of Engineering Rajahmundry", "Rajahmundry", "Andhra Pradesh", "JNTU Kakinada", ["gce rajahmundry", "gce rjy"]),
    ("Government College of Engineering Eluru", "Eluru", "Andhra Pradesh", "JNTU Kakinada", ["gce eluru"]),
    ("Government College of Engineering Vijayawada", "Vijayawada", "Andhra Pradesh", "JNTU Kakinada", ["gce vijayawada"]),
    ("Government College of Engineering Guntur", "Guntur", "Andhra Pradesh", "Acharya Nagarjuna University", ["gce guntur"]),
    ("Government College of Engineering Ongole", "Ongole", "Andhra Pradesh", "JNTU Kakinada", ["gce ongole"]),
    ("Government College of Engineering Machilipatnam", "Machilipatnam", "Andhra Pradesh", "JNTU Kakinada", ["gce machilipatnam"]),
    ("Government College of Engineering Bhimavaram", "Bhimavaram", "Andhra Pradesh", "JNTU Kakinada", ["gce bhimavaram"]),
    ("Government College of Engineering Kakinada", "Kakinada", "Andhra Pradesh", "JNTU Kakinada", ["gce kakinada"]),
    ("Sri Venkateswara University College of Engineering", "Tirupati", "Andhra Pradesh", "Sri Venkateswara University", ["svuce"]),
    ("Acharya Nagarjuna University College of Engineering", "Guntur", "Andhra Pradesh", "Acharya Nagarjuna University", ["anuce"]),
    ("RGUKT Nuzvid", "Nuzvid", "Andhra Pradesh", "RGUKT", ["rgukt nuzvid", "iiit nuzvid"]),
    ("RGUKT RK Valley", "Idupulapaya", "Andhra Pradesh", "RGUKT", ["rgukt rk valley", "iiit rk valley"]),
    ("RGUKT Ongole", "Ongole", "Andhra Pradesh", "RGUKT", ["rgukt ongole"]),
    ("RGUKT Srikakulam", "Etcherla", "Andhra Pradesh", "RGUKT", ["rgukt srikakulam"]),
    ("IIIT Sri City", "Sri City", "Andhra Pradesh", "IIIT Sri City", ["iiits"]),
]


def slugify(name: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return s[:80] or secrets.token_hex(4)


def main() -> None:
    data = json.loads(FILE.read_text(encoding="utf-8"))
    colleges = data.setdefault("colleges", [])
    existing_slugs = {c.get("slug") for c in colleges}
    existing_names = {str(c.get("name") or "").strip().lower() for c in colleges}
    now = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    added = 0
    aliased = 0

    for name, city, state, university, aliases in GOVT_COLLEGES:
        key = name.strip().lower()
        hit = next((c for c in colleges if str(c.get("name") or "").strip().lower() == key), None)
        if hit is None:
            # fuzzy: same city + shared distinctive token
            token = re.sub(r"[^a-z0-9]+", " ", key).split()
            token = [t for t in token if t not in {"college", "of", "engineering", "technology", "and", "the", "for"}]
            for c in colleges:
                if c.get("state") != state:
                    continue
                n = str(c.get("name") or "").lower()
                if city.lower() in n and all(t in n for t in token[:2] if len(t) > 3):
                    hit = c
                    break

        if hit:
            cur = hit.get("aliases") if isinstance(hit.get("aliases"), list) else []
            merged = list(dict.fromkeys([*(str(a) for a in cur), *aliases]))
            if merged != cur:
                hit["aliases"] = merged
                hit["updatedAt"] = now
                aliased += 1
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
                "website": "",
                "officialEmail": "",
                "adminName": "",
                "status": "VERIFIED",
                "aliases": aliases,
                "createdAt": now,
                "updatedAt": now,
            }
        )
        existing_slugs.add(slug)
        existing_names.add(key)
        added += 1

    FILE.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tg = sum(1 for c in colleges if c.get("state") == "Telangana")
    ap = sum(1 for c in colleges if c.get("state") == "Andhra Pradesh")
    gov = sum(
        1
        for c in colleges
        if re.search(r"\bgov(?:ernment|t\.?)?\b|university college of engineering|jntuh college of engineering|jntua college|jntu kakinada college|rgukt|iiit", str(c.get("name") or ""), re.I)
    )
    print(f"added={added} aliased={aliased} total={len(colleges)} tg={tg} ap={ap} gov_like={gov}")


if __name__ == "__main__":
    main()
