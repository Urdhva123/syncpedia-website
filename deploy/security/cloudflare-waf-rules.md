# Cloudflare WAF rules for Syncpedia

Apply in Cloudflare Dashboard → Security → WAF → Custom rules (or Rulesets API).

Zone: `syncpedia.in` (covers www, admin, students, api).

## Recommended managed

1. Enable **Cloudflare Managed Ruleset** (paranoia medium).
2. Enable **OWASP Core Ruleset** (or Cloudflare Free WAF managed).
3. **Bot Fight Mode** / Super Bot Fight (Pro+) for `api.syncpedia.in`.

## Custom rules (copy into WAF)

### 1) Challenge brute auth

```
(http.host eq "api.syncpedia.in" and
  (http.request.uri.path contains "/api/admin/google"
   or http.request.uri.path contains "/api/students/google")
 and rate(10m) > 30)
```

Action: **Managed Challenge**

### 2) Protect payments

```
(http.host eq "api.syncpedia.in" and
  http.request.uri.path contains "/api/payments/"
  and not http.request.uri.path contains "/api/payments/webhook"
  and rate(1m) > 40)
```

Action: **Block** or **Managed Challenge**

### 3) Admin API lock-down

```
(http.host eq "api.syncpedia.in" and
  http.request.uri.path contains "/api/admin/"
  and http.request.method in {"POST" "PUT" "PATCH" "DELETE"}
  and rate(5m) > 60)
```

Action: **Managed Challenge**

### 4) Block obvious scanners

```
(http.request.uri.path contains "/.env"
 or http.request.uri.path contains "/wp-admin"
 or http.request.uri.path contains "/phpmyadmin")
```

Action: **Block**

## SSL / origin

- SSL/TLS mode: **Full (strict)**
- Prefer **Authenticated Origin Pulls** so only Cloudflare can hit origin `:443`
- Or firewall: allow only [Cloudflare IP ranges](https://www.cloudflare.com/ips/) on public HTTP(S)

## Turnstile

Keep production Turnstile keys in `shared/.env` (never always-pass test keys).
