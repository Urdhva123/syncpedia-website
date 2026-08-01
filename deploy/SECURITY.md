# Syncpedia multi-layer data protection
#
# Layer 1 — Cloudflare WAF (edge)
# Layer 2 — Nginx limit_req + app WAF
# Layer 3 — Express auth / rate limits / Turnstile
# Layer 4 — Field vault (AES-256-GCM) + Postgres/Neon TLS
# Layer 5 — Redis sessions + private disk (data/private 0700)

## Quick enable on VPS

```bash
# 1) Generate vault key (store ONLY in shared .env — never commit)
openssl rand -hex 32
# Add to /var/www/syncpedia/shared/.env:
# DATA_ENCRYPTION_KEY=<64 hex chars>
# SECURITY_STRICT=true
# STUDENT_LEGACY_TOKENS=false   # after all students re-login once

# 2) Nginx rate-limit include (host edge)
#    include /var/www/syncpedia/current/deploy/nginx/waf-limit-req.conf;
#    Then inside api/server blocks: limit_req zone=syncpedia_api burst=40 nodelay;

# 3) Cloudflare — apply rules from deploy/security/cloudflare-waf-rules.md

# 4) Optional fail2ban
#    cp deploy/security/fail2ban-syncpedia.conf /etc/fail2ban/filter.d/syncpedia-api.conf
#    Add jail — see same folder
```

## What each layer protects

| Layer | Protects |
|-------|----------|
| Cloudflare WAF | Bot floods, SQLi/XSS probes, geo/IP abuse before origin |
| Nginx limit_req | Per-IP burst on `/api/` |
| App WAF | Injection/traversal patterns in query/body |
| Opaque student sessions | Stops forgeable email tokens |
| Field vault | Phone / DOB / emergency encrypted at rest |
| REQUIRE_DATABASE | No production JSON-only PII dump |
| Turnstile + Redis RL | Auth and form spam |

## Trust boundary

- Public site: marketing only
- `students.syncpedia.in` / `admin.syncpedia.in`: portals
- `api.syncpedia.in`: Express Apps API (never expose Postgres/Redis ports)
- Neon: TLS + least-privilege role; IP allowlist if available
