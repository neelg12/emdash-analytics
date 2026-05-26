import type { PluginDescriptor } from "emdash";
import type { AnalyticsPluginOptions } from "./types.js";

export type { AnalyticsPluginOptions };

/**
 * Build the EmDash plugin descriptor for the Google Analytics injector.
 *
 * Just install it:
 *
 * ```ts
 * import { analyticsPlugin } from "@incsub/emdash-analytics";
 *
 * emdash({
 *   plugins: [analyticsPlugin()],
 * });
 * ```
 *
 * Then in the admin UI: **Plugins → Google Analytics → Settings**.
 * Paste your GA4 Measurement ID (e.g. `G-XXXXXXXXXX`), click Save.
 * Changes take effect on the next public page load — no Rebuild
 * needed.
 *
 * Scope: Google Analytics 4 only. One tracking ID, one snippet
 * injected into every public page that uses <EmDashHead />.
 */
export function analyticsPlugin(
  options: AnalyticsPluginOptions = {},
): PluginDescriptor<AnalyticsPluginOptions> {
  return {
    id: "analytics-tags",
    version: "0.1.0",
    // Native format is required because we ship admin pages + a Block
    // Kit route handler (settings UI). Sandboxed plugins can't ship
    // those.
    format: "native",
    entrypoint: "@incsub/emdash-analytics/sandbox",
    options,
  };
}
