# Google Sign-In setup (Syncpedia)

Syncpedia uses **Google Identity Services (GIS)** — the Sign in with Google button returns an ID token that the browser posts to our API. It does **not** use NextAuth / OAuth redirect callbacks.

## Do not use these redirect URIs

These are wrong for this project (NextAuth-style; unused here):

- `https://admin.syncpedia.in/api/auth/callback/google`
- `https://students.syncpedia.in/api/auth/callback/google`

## Google Cloud Console → OAuth 2.0 Web Client

### Authorized JavaScript origins (required)

```
https://www.syncpedia.in
https://syncpedia.in
https://students.syncpedia.in
https://admin.syncpedia.in
```

Optional local:

```
http://localhost:3000
http://127.0.0.1:3000
```

### Authorized redirect URIs

Leave **empty** if Google allows it.

If Google requires at least one value to save the client, use page origins only (no `/api/auth/callback/...`):

```
https://www.syncpedia.in
https://students.syncpedia.in
https://admin.syncpedia.in
```

## How auth works in code

| Audience | Page | Browser posts ID token to |
|----------|------|---------------------------|
| Students | `/students/login` | `POST /api/students/google` |
| Admin | `/admin/login` | `POST /api/admin/google` |

Config endpoint returns the public client id only (e.g. `/api/students/auth-config`).

## Env

Set on the server (`.env` / `shared/.env`):

```
GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
```

Also keep CORS origins aligned with the JS origins above (`APPS_CORS_ORIGIN` in `.env.example`).

## Checklist if Google sign-in fails

1. Client ID in env matches the Google Cloud Web client.
2. Exact JS origins saved (https, no trailing slash).
3. No reliance on `/api/auth/callback/google`.
4. Hard-refresh the login page after saving Console changes (can take a few minutes to propagate).
