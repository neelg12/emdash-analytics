# Changelog

All notable changes to `@incsub/emdash-analytics` (maintained by [WPMU DEV](https://wpmudev.com)) are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] — 2026-05-21

Initial release. **Google Analytics 4 (GA4) for EmDash CMS** — paste your Measurement ID in the admin UI, hit Save, GA4 tracking lands in every public page's `<head>` on the next request.

### Added

- **Admin sidebar entry** under **Plugins → Google Analytics** with two pages:
  - **Overview** — read-only status: shows whether GA4 is active and which Measurement ID is in use.
  - **Settings** — single-field Block Kit form for the Measurement ID. Save persists to KV.
- **Per-render KV reads** — the `page:fragments` hook reads the current Measurement ID on every public page render, so admin edits propagate immediately. KV read is a single SQLite SELECT (~1 ms), negligible per render.
- **Google's canonical GA4 snippet pattern** — emits the two-tag pair (`<script async src="…googletagmanager.com/gtag/js?id=…">` + inline init) byte-identical to what Google publishes on every GA4 property's "Install manually" tab. Matches what every major WordPress GA plugin (Site Kit, MonsterInsights, GA Google Analytics) emits, ensuring Google Tag Assistant and GA4 DebugView recognise the snippet unambiguously. Uses EmDash's `external-script` + `inline-script` fragment kinds.
- **Snippet hardening** — the Measurement ID is URL-encoded before going into the loader `src` and `JSON.stringify`'d (+ `<` escaped) before being embedded in the inline init. Defence in depth even though the value is admin-controlled.
- **`settingsSchema` declaration** alongside the custom admin page. Documents the persisted key and lets EmDash's generic settings APIs read/write it via the standard PUT endpoint for scripted automation later.

### Known limitations

- **No consent gating.** Snippet fires unconditionally on every public page. In GDPR-applicable regions you typically need explicit consent before loading analytics. Pair with a cookie-consent banner (a separate plugin candidate) or front analytics behind Google Tag Manager with Consent Mode configured there.
- **No per-page exclusion.** Tracking fires on every public page that uses `<EmDashHead />`. To skip specific routes, modify the snippet generator in `src/snippets.ts` and self-host the plugin.
- **GA4 only.** GTM, Plausible, Fathom, Umami, etc. are out of scope for the initial release. Forks are welcome.

[0.1.0]: https://github.com/neelg12/emdash-analytics/releases/tag/v0.1.0
