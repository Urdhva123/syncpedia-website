# Syncpedia × Troy — Agent Training Pack

This pack is built for **Troy** (Jarvis OS) to run Syncpedia as a **major business surface**, not a thin FAQ.

## Hierarchy

```text
TROY (control plane)
 └── Syncpedia Master          ← full website
      └── Career Coach         ← Future Roadmap only
 (+ CEO OS / Students Chatbot / Ops — see constitution)
```

## Install order (Troy)

1. **`00-TROY-SYNCEDIA-CONSTITUTION.md`** — major doctrine (read + store in Troy memory)
2. **`03-SITE-KNOWLEDGE.md`** — RAG / facts
3. **`01-SYNCEDIA-MASTER.md`** — system prompt for Syncpedia Master
4. **`02-CAREER-COACH.md`** — system prompt for Career Coach child
5. **`04-TRAINING-INSTRUCTIONS.md`** — routing + evals
6. Keep **`TROY-OWNER-NOTES.md`** open — Troy appends strategic notes here

| File | Role |
|------|------|
| [00-TROY-SYNCEDIA-CONSTITUTION.md](./00-TROY-SYNCEDIA-CONSTITUTION.md) | **Flagship** — Troy × Syncpedia operating bible |
| [01-SYNCEDIA-MASTER.md](./01-SYNCEDIA-MASTER.md) | Master system prompt |
| [02-CAREER-COACH.md](./02-CAREER-COACH.md) | Career Coach system prompt |
| [03-SITE-KNOWLEDGE.md](./03-SITE-KNOWLEDGE.md) | Knowledge base |
| [04-TRAINING-INSTRUCTIONS.md](./04-TRAINING-INSTRUCTIONS.md) | How to train + smoke tests |
| [TROY-OWNER-NOTES.md](./TROY-OWNER-NOTES.md) | Living notes Troy/owner write |
| [SYNCEDIA-AGENT-BUNDLE.md](./SYNCEDIA-AGENT-BUNDLE.md) | Short all-in-one |

## Owner phrases for Troy

- `Train Syncpedia Master`
- `Train Syncpedia career coach`
- `Train Syncpedia curriculum`
- `Ask Syncpedia: …`
- `Ask Syncpedia career coach: …`
- `CEO daily brief` / `What should I do today for Syncpedia`

## Mirror into Troy app

Copy this folder to:

`jarvis os/app/data/agent-training/`

And extract prompt bodies into:

- `app/data/syncpedia-master-prompt.md`
- `app/data/syncpedia-career-coach-prompt.md`
- `app/data/syncpedia-site-knowledge.md`

## Live hosts

www.syncpedia.in · students.syncpedia.in · admin.syncpedia.in · api.syncpedia.in

## In-app management (Syncpedia Apps API)

Built into this repo so admin can manage prompts without leaving Syncpedia:

| Method | Path | Who |
|--------|------|-----|
| GET | `/api/admin/agents` | Admin — agents + pack status |
| GET/PUT | `/api/admin/agents/pack/:file` | Admin — read / save override |
| GET | `/api/admin/agents/troy/health` | Admin — Troy reachability |
| POST | `/api/admin/agents/chat` | Admin — test Master/Coach via Troy |
| POST | `/api/agents/chat` | Public — optional Troy-backed guide |
| GET | `/api/agents` | Public — agent list |

Admin UI: **admin.syncpedia.in → Agents** tab.

Env:

```bash
TROY_API_BASE=http://127.0.0.1:5175
TROY_API_TOKEN=
```

Overrides save to `server/data/agents/` (precedence over `docs/agent-training/`).
Roadmap LLM polish loads Career Coach prompt from the same pack.
