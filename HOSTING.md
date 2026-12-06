# Self-hosting guide (wa-inbox)

This file is for the programmer who deploys the project on his own server. Two products share this repo:
`main` (chamber / Academy WhatsApp platform) and `saas` (the sale edition with licence activation). They have
diverged, so deploy one branch per service and do not mix them.

Secrets rule: values for tokens, passwords, database URLs and keys are given to you through a secure channel
(never inside the source package). Put them in your host's secret store or a `.env` file that is not committed.
See `.env.example` for every variable name the code reads.

## 1. Requirements
- Node.js 22.5 or newer (uses the built-in SQLite). `npm install`, then `npm run start` (runs `node src/start.js`).
- The app does NOT read a `.env` file by itself. Either set the variables in your host or process manager (pm2
  ecosystem file, systemd `EnvironmentFile=`, container env), or start it with `node --env-file=.env src/start.js`.
- HTTPS in front of the app (nginx + certbot, or your host's proxy). Meta only calls an HTTPS webhook.
- Health check: `GET /api/health` returns `{"ok":true,...}`.

## 2. Data and persistence
- The app stores its data in a SQLite file under `./data/` (relative to the working directory).
- On a host with a persistent disk (VPS, paid containers): mount a persistent folder at `./data`, leave
  `BACKUP_REPO` and `BACKUP_TOKEN` unset, and run a daily cron, for example
  `tar czf backup-$(date +%F).tgz data/` copied off the server.
- On a host with a disposable disk (free tiers): set `BACKUP_REPO` and `BACKUP_TOKEN`. The app saves a snapshot to
  that private GitHub repo on shutdown and every 5 minutes when data changed, and restores it on start ONLY when the
  local database file is missing.
- NEVER run two copies against the same backup repo/file or the same database. Two live copies overwrite each
  other's backups. On `saas`, each install needs its own `BACKUP_PATH`.
- Do not redeploy within 5 minutes of a data change on a disposable disk; wait for the next backup.

## 3. Production settings checklist
- `AUTH_SECRET`: set a long random value so login sessions survive restarts.
- `META_APP_SECRET` and `WEBHOOK_SIGNATURE_ENFORCE=1`: webhook calls are rejected unless Meta's signature matches.
- `PORT`: the port your proxy forwards to (default 3000).
- `RECAPTCHA_SITE_KEY` / `RECAPTCHA_SECRET` (main): the login page shows a reCAPTCHA v2 checkbox. The key's domain
  list in the reCAPTCHA admin must include your public hostname, or the widget shows "Invalid domain for site key"
  (Google can take a few minutes to apply a change).

## 4. Meta webhook switch
1. Meta app > WhatsApp > Configuration: callback URL `https://<your-domain>/webhook`, verify token = your
   `VERIFY_TOKEN`, subscribe to the `messages` field.
2. There is one app-level callback URL, so pointing it at the new host moves all traffic at once. Bring the new
   host up and restored first, change the URL, then stop the old host. Meta retries failed deliveries for a while.
3. Do not set or leave a number-level webhook override pointing at an old address.
4. WhatsApp templates and the phone number stay on the same WABA when only the host changes.

## 5. Academy app (separate repo `academy-trial`, private)
- Node app (`node server.mjs`) using Postgres (Supabase). Needs `DATABASE_URL` (and the DB password variable it
  reads), `PG_SSL_CA`, and a few host settings. It reads `PUBLIC_ORIGIN` (the exact public URL, for example
  `https://academy.example.com`), `SECURE_COOKIES=1` when served over HTTPS, and `TRUST_PLATFORM_PROXY=1` when behind
  a reverse proxy. A wrong `PUBLIC_ORIGIN` breaks login and cookies.
- Never run two Academy workers against the same database at the same time. Move by stopping the old one first.
- Backups of the Academy database are made with `pg_dump` (nightly, encrypted, off the server). Keep an equivalent
  on your host.

## 6. Licence activation (sale edition, `saas`)
- Each install shows an install code and stays locked until a signed activation code for that install is entered.
- The code only contains the PUBLIC verification key. The PRIVATE signing key is kept by the owner and is used in the
  owner console (`wa-inbox-owner`, a static page signing in the browser). It is never part of this repository or of
  any package, and must not be requested or committed.

## 7. Keep-alive
- On an always-on host nothing is needed. On a sleeping free host, ping `/api/health` every 5 minutes
  (for example cron-job.org).

## 8. Status of features
- Inbox, templates, campaigns, bot, contacts import (paste), department privacy, webhook signature check: working
  and in use.
- E-commerce (Salla, Zid, Shopify) in `saas`: phase 2, tested with mock data only. No real store is connected and
  no abandoned-cart or order messages are sent. Do not enable it for real customers before a trial on an
  authorized store and secure storage of its keys.
