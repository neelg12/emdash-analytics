import { PluginDescriptor } from 'emdash';
import { A as AnalyticsPluginOptions } from './types-B5GZEowP.js';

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
declare function analyticsPlugin(options?: AnalyticsPluginOptions): PluginDescriptor<AnalyticsPluginOptions>;

export { AnalyticsPluginOptions, analyticsPlugin };
