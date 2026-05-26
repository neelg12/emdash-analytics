# @incsub/emdash-analytics

> Built and maintained by [WPMU DEV](https://wpmudev.com).

Drop-in **Google Analytics 4** for [EmDash CMS](https://emdash.dev). Install the plugin once, paste your GA4 Measurement ID in the admin, hit Save. Tracking snippet lands in the `<head>` of every public page on the next request — no code edits, no Hub Rebuild.

That's it. One field, one purpose.

---

## Why this plugin exists

EmDash core ships SEO meta, Open Graph, sitemap, JSON-LD, and search-engine verification out of the box. The one thing it doesn't ship is a way to add Google Analytics — and editing your Astro layout (or restarting the app every time something changes) gets old fast.

This plugin gives non-developer admins a single place to paste their Measurement ID and have it go live immediately.

---

## Install

### On WPMU DEV Hosting

1. SSH into your hosting and edit `package.json` in your EmDash site root:

   ```diff
     "dependencies": {
   +   "@incsub/emdash-analytics": "github:neelg12/emdash-analytics#v0.1.0"
     }
   ```

2. Edit `astro.config.mjs` — add the import and pass `analyticsPlugin()` with no arguments:

   ```js
   import { defineConfig } from "astro/config";
   import emdash from "emdash/astro";
   import { sqlite } from "emdash/db";
   import { analyticsPlugin } from "@incsub/emdash-analytics";

   export default defineConfig({
     output: "server",
     integrations: [
       emdash({
         database: sqlite({ url: "file:./data.db" }),
         plugins: [
           analyticsPlugin(),   // ← no args; configure in admin UI
         ],
       }),
     ],
   });
   ```

3. **Click Rebuild in the WPMU DEV Hub.**

4. Open the EmDash admin → **Plugins → Google Analytics → Settings**. Paste your **GA4 Measurement ID** (format `G-XXXXXXXXXX`). Click **Save**.

5. Visit any public page on your site. The GA4 snippet is now in the `<head>`. Verify in DevTools → Elements, or by checking your GA4 Realtime view.

### Local development

```bash
npm install github:neelg12/emdash-analytics#v0.1.0
```

Then wire into `astro.config.mjs` and restart `npx emdash dev`.

For development against an in-progress copy of the plugin:

```bash
npm install file:../path/to/emdash-analytics
```

No Vite config tweaks required. This plugin ships only compiled JavaScript and TypeScript declarations (no Astro components, no React), so `npm install file:` symlinks work cleanly without any `dedupe` or `noExternal` hints.

---

## Where to find your Measurement ID

In Google Analytics:

1. Open the **Admin** gear (bottom-left).
2. Under **Data collection and modification**, click **Data streams**.
3. Click your **Web** stream.
4. Look for **Measurement ID** in the top-right of the stream details. Format: `G-XXXXXXXXXX`.

Paste that into the EmDash admin Settings field. Done.

---

## How it works

EmDash core renders every public page through `<EmDashHead />`, which calls the `page:fragments` hook to collect head/body contributions from every registered plugin. When you have a Measurement ID configured, this plugin returns two fragments — exactly Google's canonical GA4 snippet:

```html
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXXXXX');
</script>
```

Byte-identical to what Google publishes on the "Install manually" tab of every GA4 property. Same pattern every major WordPress GA plugin (Site Kit, MonsterInsights, GA Google Analytics) emits. This means:

- **Google Tag Assistant** recognises the snippet unambiguously.
- **GA4 DebugView** picks up events without any compatibility tricks.
- The browser handles `<script async>` natively for optimal resource prioritisation (better than a JS-created script tag at runtime).
- The external URL can be whitelisted in your `Content-Security-Policy` `script-src`, leaving only the small init block to handle as `'unsafe-inline'`.

Per render, the plugin:

1. Reads the Measurement ID from KV (one SQLite SELECT, ~1 ms).
2. If non-empty, returns two page-fragment contributions — one `external-script` for the loader URL, one `inline-script` for the dataLayer init.
3. EmDash assembles them into the page `<head>` in declaration order.

KV is read per render rather than cached because:
- SQLite reads are negligibly cheap (~1 ms).
- Admin edits become visible on the very next page load with zero invalidation logic.
- For a site doing hundreds of page renders per second, an extra ms per render is in the noise.

---

## Verifying it works

After saving the Measurement ID:

1. Visit any public page on your site.
2. DevTools → **Elements** → expand `<head>` — you should see one `<script>` tag containing the GA4 loader IIFE.
3. DevTools → **Network** → reload, filter by `googletagmanager.com` — you should see `gtag/js?id=G-XXXXXXXXXX` being fetched.
4. Open your **GA4 → Realtime** view — pageviews should appear within ~30 seconds.

The Hub server logs show a one-line summary on plugin activate (after install / restart):

```
[emdash-analytics] activated — GA4 tracking G-XXXXXXXXXX. Edit in admin → Plugins → Google Analytics → Settings.
```

And after every Save:

```
[emdash-analytics] settings updated, ga4MeasurementId="G-XXXXXXXXXX"
```

---

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `<script>` not appearing in `<head>` | Page layout doesn't use `<EmDashHead />` | Wrap your `<head>` content with `<EmDashHead />` (default EmDash layouts already do this) |
| Saved but no events in GA4 | Wrong Measurement ID format | Must start with `G-` followed by alphanumerics. Make sure you copied the Measurement ID, NOT the GA4 Property ID (which is digits only) |
| Settings page doesn't appear in sidebar | Plugin not loaded | Confirm `analyticsPlugin()` is in your `astro.config.mjs` plugin list; check Hub logs for `[emdash-analytics] activated` |
| Snippet visible but provider script blocked | Ad blocker | Expected — Google Analytics is the #1 blocked category. Server-side analytics is the alternative (out of scope) |

---

## Privacy notes

- **No consent gating built in.** The snippet fires unconditionally on every public page. In GDPR-applicable regions you typically need explicit consent before loading GA. Wait for the companion `@incsub/emdash-cookie-consent` plugin (not yet built), or front analytics behind Google Tag Manager with Consent Mode configured there.
- **Measurement IDs are public.** They're in HTML served to every visitor. No need to treat them as secrets — that's why they live in plain settings rather than `.env` files.

---

## What about GTM, Plausible, Fathom, Umami?

Earlier versions of this plugin (v1, v2) shipped GTM, Plausible, Fathom, Umami, and a custom JS escape hatch alongside GA4. v3.0.0 narrowed scope to GA4 only — one provider, one field, no decisions to make.

If you need GTM specifically, the snippet is small (~5 lines) and can be added back by forking this plugin or by injecting it via your own `page:fragments` hook in a separate plugin. Same for the other providers. The v2.x code is preserved in the git history at tag `v2.0.0` if you want to copy from there.

---

## Limitations

1. **GA4 only.** GTM, Plausible, Fathom, Umami, and custom JS were dropped in v3.0.0 — see "What about…" above.
2. **No per-page exclusion.** Tracking fires on every public page. To skip specific routes, modify the snippet generator in `src/snippets.ts` and self-host the plugin.
3. **No consent integration.** See Privacy notes above.
4. **Single-site config.** Each EmDash install has its own settings — no cross-site sync.

---

## Developing the plugin

```bash
git clone https://github.com/neelg12/emdash-analytics.git
cd emdash-analytics
npm install
```

Make your changes in `src/`. Then **build before committing or testing in a consumer site**:

```bash
npm run build       # regenerates dist/
npm run typecheck   # optional: confirms TS is clean
```

The compiled `dist/` is **committed to git** so GitHub installs work without needing the consumer's host to run a build step.

---

## Made by

[WPMU DEV](https://wpmudev.com) — managed hosting and WordPress tooling used by 100k+ agencies. Questions, bug reports, or feature requests welcome at [github.com/neelg12/emdash-analytics/issues](https://github.com/neelg12/emdash-analytics/issues).

---

## License

MIT — see [LICENSE](./LICENSE).
