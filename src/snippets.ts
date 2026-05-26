/**
 * Google Analytics 4 snippet generators.
 *
 * Produces Google's canonical `<script async src=...>` + inline init
 * pair — the literal snippet you'll find on every GA4 property's
 * "Install manually" tab in Google Analytics. Same pattern used by
 * every major WordPress GA plugin (Site Kit, MonsterInsights, GA
 * Google Analytics).
 *
 * Why canonical and not the older dynamic-injection IIFE pattern?
 *
 *   1. Browser handles `<script async>` natively — better resource
 *      prioritisation than a JS-created script tag at runtime.
 *   2. Google Tag Assistant and the GA4 DebugView verifier recognise
 *      the canonical pattern unambiguously.
 *   3. Plays nice with CSP: the external script URL can be whitelisted
 *      in `script-src`; only the small init block needs inline-script
 *      allowance.
 *   4. Matches Google's documentation 1:1 — what they publish is what
 *      our plugin emits.
 *
 * Emits via EmDash's `page:fragments` hook as two separate fragments:
 *   - `external-script` for `https://www.googletagmanager.com/gtag/js?id=...`
 *   - `inline-script`   for the dataLayer init + `gtag('config', ...)`
 */

const GTAG_LOADER_BASE = "https://www.googletagmanager.com/gtag/js";

/**
 * Embed-safe JSON-encode for use inside script bodies. Prevents
 * `</script>` and similar from breaking out of our inline `<script>`
 * (defence in depth even though values come from admin-entered KV).
 */
function jsLiteral(value: string): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

/**
 * The URL for the external `<script async src="…">` tag.
 * Example output: `https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX`.
 *
 * No escaping of `measurementId` for the URL is done here because
 * EmDash's `external-script` fragment renderer applies HTML-attribute
 * escaping on `src` itself (verified in core/src/page/fragments.ts).
 */
export function ga4LoaderUrl(measurementId: string): string {
  return `${GTAG_LOADER_BASE}?id=${encodeURIComponent(measurementId)}`;
}

/**
 * The inline init snippet. Initialises the dataLayer queue, defines
 * `gtag()`, and registers the GA4 config command. Byte-identical to
 * Google's published inline block, just with the measurement ID
 * substituted via `JSON.stringify` for safety.
 */
export function ga4InitSnippet(measurementId: string): string {
  const id = jsLiteral(measurementId);
  return `window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', ${id});`;
}
