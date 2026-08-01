# How to Train Syncpedia Agents (Troy)

## Goal
Make Troy’s Syncpedia stack one of the strongest product brains you run: full site mastery + Career Coach depth + CEO honesty + living owner notes.

## 1. Load the constitution first
In Troy memory / training:

1. Ingest **`00-TROY-SYNCEDIA-CONSTITUTION.md`** (doctrine + rails + agent map)
2. Index **`03-SITE-KNOWLEDGE.md`**
3. Keep **`TROY-OWNER-NOTES.md`** writable for Troy appends

## 2. Train Syncpedia Master
- Agent: Syncpedia Master (`agent.website.syncpedia.head`)
- System: paste **`01-SYNCEDIA-MASTER.md`** (below the `---` rule)
- Knowledge: site knowledge + constitution §3–5
- Temp: 0.3–0.5

## 3. Train Career Coach (child)
- Agent: Syncpedia Career Coach (`agent.website.syncpedia.career_coach`)
- System: paste **`02-CAREER-COACH.md`**
- Parent: Syncpedia Master
- Temp: 0.4–0.6

## 4. Routing block (Master)

```text
ROUTING UNDER TROY:
- Career tracks / ladders / “what to learn next” / roadmap tasks / package-by-track → call Syncpedia Career Coach
- Site navigation, login, courses list, curriculum viewer, job-apply how-to, payments/policy, contact → Syncpedia Master
- Owner metrics / “what should I do today for Syncpedia” → Syncpedia CEO OS (not Master)
- Missing data → say "not connected" (owner) or honest "not on the site yet" (customer)
```

## 5. Owner phrases
`Train Syncpedia Master` · `Train Syncpedia career coach` · `Train Syncpedia curriculum` · `Ask Syncpedia:` · `Ask Syncpedia career coach:` · `CEO daily brief`

## 6. Smoke evals
See constitution §11 and:

**Master:** GIS not NextAuth · courses/PDF · apply 3 steps · refuse secrets · no guarantees  
**Coach:** AI→ai-ml · React fresher→frontend/full-stack · no invented courses · indicative salaries only  
**Troy/owner:** empty snapshot → not connected · career ask handoff Master→Coach

## 7. After every Syncpedia release
1. Update `03-SITE-KNOWLEDGE.md` if routes/courses/jobs changed  
2. Retrain Master (+ Coach if tracks changed)  
3. Append a note in `TROY-OWNER-NOTES.md`  

## 8. Mirror path
Website: `docs/agent-training/`  
Troy app: `jarvis os/app/data/agent-training/` + extracted `syncpedia-*-prompt.md` files
