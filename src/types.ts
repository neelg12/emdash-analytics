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
export interface AnalyticsPluginOptions {
  // Reserved — no options as of v3.0.0.
}

/**
 * The full set of analytics settings stored in KV. v3.0.0 ships a
 * single field: the GA4 measurement ID. Empty string = analytics
 * disabled.
 */
export interface AnalyticsSettings {
  ga4MeasurementId: string;
}

/** KV key prefix used by every persisted analytics setting. */
export const SETTINGS_PREFIX = "settings:";

/**
 * Default values used when KV has no entry yet (first install) or when
 * the admin clears the field. Empty = disabled.
 */
export const DEFAULT_SETTINGS: AnalyticsSettings = {
  ga4MeasurementId: "",
};
