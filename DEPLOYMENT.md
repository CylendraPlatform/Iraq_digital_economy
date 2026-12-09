# Iraqi Crypto & Blockchain Ecosystem Showcase — Deployment Runbook

> **Status:** the target Netlify project and production domain for this showcase are
> **not decided yet** (تُحدّد لاحقاً). Do not deploy until the owner confirms them.
> This repository was converted from an earlier project; do **not** reuse that
> project's Netlify site, site id or custom domain without an explicit decision.

This is the only supported way to deploy the site once a target is chosen.

## DO NOT deploy `app/dist` alone for the production authenticated site

Do not drag `app/dist` into the Netlify UI. Do not run `netlify deploy --dir dist`
without a build. Do not upload a zip of `dist`.

`dist` contains only the static bundles. It does not contain:

- the Netlify Functions in `app/netlify/functions/` (`auth-login`, `auth-session`, `auth-logout`), or
- the Netlify Edge Function in `app/netlify/edge-functions/` (`auth-guard`).

Those are separate deploy artifacts that Netlify only produces when it runs a
build. A `dist`-only deploy therefore ships a site where:

- `POST /api/auth/login` redirects to `/.netlify/functions/auth-login`, which does
  not exist, and returns **404**, so nobody can sign in; and — far worse —
- `auth-guard` is not on the site at all, so `/protected/*` is served as ordinary
  public static files. The protected proposal bundle and any protected documents become
  readable by anyone with the URL.

This is not hypothetical. The production deploy of 2026-09-20 was a manual drop
deploy and Netlify reported `No functions deployed` and `No edge functions
deployed` for it.

## 1. Prerequisites

- **Node.js 22** (matches CI and the Netlify Functions runtime `nodejs22.x`).
- **npm 11.** `package-lock.json` is authored by npm 11. npm 10, which ships with
  Node 22, resolves one dependency differently and rejects the lock as out of
  sync, so CI installs npm 11 explicitly. If `npm ci` reports missing packages,
  check `npm -v` first.
- The Netlify CLI is pinned as a dev dependency (`netlify-cli`). Use the repo's
  copy through `npm run`/`npx`; do not rely on a globally installed CLI of
  unknown version.

## 2. Canonical working directory

All commands below run from **`app/`**.

`app/netlify.toml` is the canonical configuration. The repository root
`netlify.toml` declares `base = "app"` and nothing else: Netlify reads the root
file only to find the base directory, changes into it, and then reads the
netlify.toml found there, which takes precedence. Verified with
`netlify build --dry` from the repository root, which reports:

```
Current directory  <repo>/app
Config file        <repo>/app/netlify.toml
```

Anything other than `base` in the root file is dead configuration that drifts out
of sync silently. `npm run check:netlify-config` fails the build if that
invariant, or the edge-route coverage described in step 5, is broken.

## 3. Install

```bash
npm ci
```

## 4. Netlify login and site linking

```bash
npx netlify login
npx netlify status
```

`netlify status` must report the project chosen for this showcase
(`<SITE_URL>`, to be decided). If the directory is not linked:

```bash
npx netlify link --id <NETLIFY_SITE_ID>
```

**Never run `netlify init` or `netlify sites:create`.** A second site would not
carry the custom domain or the environment variables, and the real site would
keep serving the broken deploy. Never change the production DNS,
custom-domain ownership or TLS configuration as part of a deployment.

## 5. Verify environment variables

```bash
npx netlify env:list
```

Two variables must exist and be available to Functions and Edge Functions in
the **production** context:

| Name | Purpose |
| --- | --- |
| `LAB_ACCESS_CODE` | Independent access code for `/lab` |
| `ACCESS_SESSION_SECRET` | HMAC-SHA256 key for the session cookie (internal name `madhmun_session`, kept unchanged for compatibility) |

The proposal entry is intentionally passwordless: clicking the public entry
button requests a signed `proposal` session from `POST /api/auth/login`. Direct
requests to protected assets still fail closed without that session. The lab
remains separate and continues to require `LAB_ACCESS_CODE`.

`ACCESS_SESSION_SECRET` must be **at least 32 characters**. Both `auth-login.mts`
and `auth-guard.ts` enforce that minimum and fail closed (503) below it — the
site denies access rather than exposing anything, but nobody can sign in either.

Never print these values into a terminal transcript, a log, a screenshot or a
commit. Set and read them only through the Netlify UI or `netlify env:set`.

## 6. Build and test before deploying

```bash
npm run check:secrets
npm run check:netlify-config
npm run lint
npm run build
npm run validate:assets
npm run check:seo
npm run test:smoke
npm run test:netlify
```

`test:netlify` is the one that proves the deployment model itself: it runs the
real Netlify local runtime (netlify.toml routing, the bundled Node Functions and
the Deno Edge Function) and asserts that login returns 401 rather than 404, that
`/protected/*` fails closed, that the proposal and lab roles stay isolated, and
that the public landing assets stay public. `test:smoke` alone cannot catch a
missing Function or Edge Function, because it runs against `vite preview` where
`scripts/vite-auth-plugin.ts` simulates that layer.

## 7. Preview deploy

```bash
npm run deploy:preview
```

This runs `netlify deploy --build`: Netlify runs the build, bundles the
Functions and the Edge Function, and publishes a draft URL. Verify the draft URL
with the checks in step 9 before touching production.

## 8. Production deploy

```bash
npm run deploy:prod
```

This runs `netlify deploy --build --prod`. Confirm that the CLI summary reports
the three functions and the `auth-guard` edge function. If it says
`No functions deployed` or `No edge functions deployed`, **stop** — the deploy is
the broken `dist`-only shape and must not be published.

## 9. Post-deploy verification

```bash
BASE=<SITE_URL>

# Must be 200 with {"authenticated":false}
curl -s "$BASE/api/auth/session"

# Must be 200 (passwordless proposal session), never 404
curl -s -o /dev/null -w '%{http_code}\n' -X POST "$BASE/api/auth/login" \
  -H 'Content-Type: application/json' -d '{"role":"proposal"}'

# Must be 403 — this is the exposure check
curl -s -o /dev/null -w '%{http_code}\n' "$BASE/protected/proposal/index.html"
curl -s -o /dev/null -w '%{http_code}\n' "$BASE/protected/example-document.pdf"
curl -s -o /dev/null -w '%{http_code}\n' "$BASE/protected/images/hero-phone.png"

# Must be 302 to the public entry
curl -s -o /dev/null -w '%{http_code}\n' -H 'Accept: text/html' "$BASE/proposal"

# Must stay 200 — public landing assets
curl -s -o /dev/null -w '%{http_code}\n' "$BASE/favicon.svg"
curl -s -o /dev/null -w '%{http_code}\n' "$BASE/images/og-image.png"
```

Then open the project through the landing-page entry button and confirm the
showcase renders, including any media marked `ready` in `src/config/content-manifest.json`.

Deploy details, including whether functions and edge functions were included, can
also be read from the deploy summary:

```bash
npx netlify api getSiteDeploy --data '{"site_id":"<NETLIFY_SITE_ID>","deploy_id":"<deploy-id>"}'
```

## 10. Rollback

```bash
npx netlify deploy:list
npx netlify rollback
```

`netlify rollback` republishes the previous deploy. Only roll back to a deploy
that itself contained the functions and edge functions — rolling back onto a
`dist`-only drop deploy re-opens `/protected/*` to the public. Check the target
deploy's summary first, and re-run the step 9 verification immediately after any
rollback.

If no safe earlier deploy exists, deploy forward from a known-good commit using
steps 3–8 rather than rolling back.
