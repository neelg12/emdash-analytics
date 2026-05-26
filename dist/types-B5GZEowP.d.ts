/**
 * Public options for `analyticsPlugin(options)`.
 *
 * Configuration is admin-UI driven — tracking IDs live in EmDash's KV
 * store and are edited from the admin Settings page. No provider config
 * belongs in `astro.config.mjs`.
 *
 * This interface is intentionally empty for now, kept as a public type
 * so future per-deployment overrides can be added without changing the
 * call shape.
 */
interface AnalyticsPluginOptions {
}

export type { AnalyticsPluginOptions as A };
