# Changelog

All notable changes to this project are documented in this file.

The format is based on Keep a Changelog (https://keepachangelog.com/en/1.1.0/),
and this project adheres to Semantic Versioning (https://semver.org/spec/v2.0.0.html).

## [0.5.0] - 2026-12-06

### Added

**Signup switch in the dashboard (admin only)**
- New `app_settings` table (migration `0005_app_settings.sql`) storing `allow_signup`.
- `GET /api/admin/settings` / `PUT /api/admin/settings` — admin-only; non-admins get `403`
  and never see the card in the dashboard.
- `GET /api/public/signup-status` — unauthenticated, `Cache-Control: no-store`, so the
  login page can hide the "sign up" link the moment an admin flips the switch.
- `AdminPanel.tsx` card in the dashboard: one toggle, shows who changed it and when.
- Admins are configured with the Cloudflare environment variable `ADMIN_EMAIL`
  (comma-separated for several admins). `HOSTING_MODE=self` still treats the operator as admin.
- The switch lives in D1, so toggling takes effect on the next request — **no redeploy needed**
  (unlike Pages environment variables). `ALLOW_SIGNUP` now only supplies the initial value.

### Changed

- **Returned URLs prefer the request's own origin.** `resolvePublicBaseUrl()` uses the
  host the request arrived on (e.g. an extension calling `https://pixletter.mb24api.de5.net/`
  gets that domain back) and only falls back to `PIXEL_DOMAIN` for localhost-style requests.
  Applies to pixel, click-tracking and opt-out URLs.
- `createAuth()` is now async (it reads the signup switch from D1), and both the
  `/api/auth/*` handler and the tenant middleware `await` it. The signup hook re-reads the
  switch on every attempt, so a toggle also closes the door on in-flight signup forms.
- CORS `allowMethods` now includes `PUT` and `PATCH`.

### Fixed

- `CHANGELOG.md` had a duplicated section and a stray shell heredoc fragment; rewritten.

## [0.3.0] - 2026-05-30

First public release. Open-source, self-hosted email open & click tracking for Gmail,
running entirely on Cloudflare (Workers + D1 + Pages). $0/month. AGPLv3.

### Added

**Tracking API (Cloudflare Workers + Hono)**
- Email registration (POST /api/emails) returning tracking ID, pixel URL, tracked links, and opt-out URL
- Open tracking via 1x1 GIF pixel handler (GET /pixel/:id.gif)
- Click tracking via link redirector (GET /r/:id)
- Email list and detail endpoints with open/click counts and open timeline
- Account usage endpoint and GDPR data export/deletion endpoints

**Chrome extension (Manifest V3, Gmail)**
- Track on/off toggle in the Compose window
- Automatic tracking-pixel injection and link rewriting on send
- Sent-folder status icons: single check (sent) / double check (opened)
- Settings popup for API URL, API key, and optional Slack webhook

**Dashboard (React 19 + Vite, Cloudflare Pages)**
- Chronological send history
- Per-email open timeline with User-Agent and Gmail-image-proxy detection
- Aggregate open rate / click rate
- Search and filter by recipient, subject, or tag

**Multi-tenant & auth**
- Better Auth (email/password + Google OAuth)
- API-key auth for the extension (SHA-256 hashed storage)
- HOSTING_MODE toggle: self (OSS) / hosted
- Monthly send limits (free: 500/month; new accounts: 10 per 24h)

**Privacy & compliance (enforced in code)**
- One-click opt-out URL + footer injected into every tracked email (forced in hosted mode)
- Public opt-out page (no auth required)
- IP addresses pseudonymized via SHA-256 - raw IPs never stored
- Email body content never stored (subject + metadata only)
- GDPR data export and deletion (Article 17)
- Auto-suspend accounts after 10+ opt-outs
- Documented prohibited-use policy (no partner surveillance, non-consensual monitoring, etc.)

**Observability & security**
- X-Request-ID / X-Response-Time response headers
- Rate limiting (100 req/min per IP)
- CORS origin restriction via ALLOWED_ORIGINS
- Slack open notifications (throttled to 1/hour per email)
- Cloudflare Workers Analytics

**Operations & docs**
- One-click "Deploy to Cloudflare" button
- Self-host guide, API reference, and architecture/decision records (ADR-001..004)
- 29 tests (Vitest + @cloudflare/vitest-pool-workers), TypeScript strict mode, GitHub Actions CI

### Security
- Known dev-dependency advisories (wrangler 3.x, undici, esbuild) do not affect the
  production Workers runtime. See SECURITY.md for analysis.

[0.5.0]: https://github.com/dkamehat/pixletter/releases/tag/v0.5.0
[0.3.0]: https://github.com/dkamehat/pixletter/releases/tag/v0.3.0
