"""Parse Syncpedia quiz .docx banks into JSON (120 MCQ + 60 true/false)."""
from __future__ import annotations

import json
import os
import re
import xml.etree.ElementTree as ET
import zipfile

NS = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
SRC = r"f:\sync pa images"
OUT = r"f:\SYNCPEDIA\community\src\lib\quiz-banks"

FILES = [
    ("01_Computer_and_Tech_Basics_Quiz.docx", "seed_qz_01"),
    ("02_JavaScript_Essentials_Quiz.docx", "seed_qz_02"),
    ("03_Git_and_DevOps_Basics_Quiz.docx", "seed_qz_03"),
    ("04_Python_for_Developers_Quiz.docx", "seed_qz_04"),
    ("05_React_and_Web_Basics_Quiz.docx", "seed_qz_05"),
    ("06_SQL_and_Databases_Quiz.docx", "seed_qz_06"),
    ("07_Cloud_Computing_101_Quiz.docx", "seed_qz_07"),
    ("08_Cybersecurity_Essentials_Quiz.docx", "seed_qz_08"),
    ("09_Data_Structures_and_Algorithms_Quiz.docx", "seed_qz_09"),
    ("10_APIs_and_System_Design_Quiz.docx", "seed_qz_10"),
]

Q_START = re.compile(r"^(\d{1,3})\.\s+(.*)$")
OPT = re.compile(r"^([A-D])\)\s+(.*)$")
KEY = re.compile(r"(\d{1,3}):(A|B|C|D|True|False)")
LETTER = {"A": 0, "B": 1, "C": 2, "D": 3}


def paragraphs(path: str) -> list[str]:
    with zipfile.ZipFile(path) as z:
        root = ET.fromstring(z.read("word/document.xml"))
    out: list[str] = []
    for p in root.iter(NS + "p"):
        s = "".join((n.text or "") for n in p.iter(NS + "t")).strip()
        if s:
            out.append(s)
    return out


def parse_keys(paras: list[str]) -> dict[int, object]:
    idx = next(i for i, s in enumerate(paras) if s.strip().lower().startswith("answer key"))
    blob = " ".join(paras[idx:])
    keys: dict[int, object] = {}
    for m in KEY.finditer(blob):
        n = int(m.group(1))
        v = m.group(2)
        keys[n] = LETTER[v] if v in LETTER else (v == "True")
    return keys


def parse_questions(paras: list[str], keys: dict[int, object]) -> list[dict]:
    body: list[str] = []
    for s in paras:
        if s.strip().lower().startswith("answer key"):
            break
        body.append(s)

    by_num: dict[int, dict] = {}
    current: int | None = None
    for s in body:
        if s in ("True          False", "True", "False") or s.replace(" ", "") == "TrueFalse":
            continue
        qm = Q_START.match(s)
        if qm:
            current = int(qm.group(1))
            prompt = qm.group(2).strip()
            if current <= 120:
                by_num[current] = {"id": f"q{current:03d}", "type": "mcq", "prompt": prompt, "options": ["", "", "", ""]}
            else:
                by_num[current] = {"id": f"q{current:03d}", "type": "true_false", "prompt": prompt}
            continue
        om = OPT.match(s)
        if om and current is not None and current in by_num and by_num[current]["type"] == "mcq":
            by_num[current]["options"][LETTER[om.group(1)]] = om.group(2).strip()
            continue
        if current is not None and current in by_num:
            by_num[current]["prompt"] += " " + s

    questions: list[dict] = []
    for n in range(1, 181):
        q = by_num.get(n)
        if not q:
            raise SystemExit(f"missing question {n}")
        ans = keys.get(n)
        if ans is None:
            raise SystemExit(f"missing answer {n}")
        if q["type"] == "mcq":
            if any(not opt for opt in q["options"]):
                raise SystemExit(f"incomplete options for {n}: {q}")
            if not isinstance(ans, int) or ans not in (0, 1, 2, 3):
                raise SystemExit(f"bad MCQ answer {n}: {ans}")
        else:
            if not isinstance(ans, bool):
                raise SystemExit(f"bad TF answer {n}: {ans}")
        q["answer"] = ans
        questions.append(q)
    return questions


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    for fname, qid in FILES:
        path = os.path.join(SRC, fname)
        paras = paragraphs(path)
        keys = parse_keys(paras)
        if len(keys) != 180:
            raise SystemExit(f"{fname}: expected 180 keys, got {len(keys)}")
        questions = parse_questions(paras, keys)
        out_path = os.path.join(OUT, f"{qid}.json")
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(questions, f, ensure_ascii=False, indent=0)
        print(f"{qid}: {len(questions)} questions -> {out_path}")


if __name__ == "__main__":
    main()
