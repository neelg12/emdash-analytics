/**
 * Centralised read/write for analytics settings stored in EmDash's KV.
 *
 * Keeping all KV access in one module means the admin form and the
 * page:fragments hook agree on key names, defaults, and value coercion
 * — no chance of one place writing `settings:ga4MeasurementId` while
 * another reads `settings:ga4_measurement_id`.
 */
import type { PluginContext } from "emdash";
import {
  type AnalyticsSettings,
  DEFAULT_SETTINGS,
  SETTINGS_PREFIX,
} from "./types.js";

/**
 * Load every analytics setting from KV in parallel. Missing keys fall
 * back to `DEFAULT_SETTINGS` (empty strings = provider disabled).
 */
export async function readSettings(
  ctx: PluginContext,
): Promise<AnalyticsSettings> {
  const keys = Object.keys(DEFAULT_SETTINGS) as Array<keyof AnalyticsSettings>;
  const values = await Promise.all(
    keys.map((k) => ctx.kv.get<string>(`${SETTINGS_PREFIX}${k}`)),
  );
  const result = { ...DEFAULT_SETTINGS };
  keys.forEach((key, i) => {
    const v = values[i];
    if (typeof v === "string") result[key] = v;
  });
  return result;
}

/**
 * Persist all analytics settings to KV. Any value not in the input is
 * left untouched. Empty strings are honoured (they disable a provider).
 */
export async function writeSettings(
  next: Partial<AnalyticsSettings>,
  ctx: PluginContext,
): Promise<void> {
  const entries = Object.entries(next).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string",
  );
  await Promise.all(
    entries.map(([k, v]) => ctx.kv.set(`${SETTINGS_PREFIX}${k}`, v)),
  );
}
