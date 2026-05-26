/**
 * Settings page for the analytics plugin.
 *
 * Single-field Block Kit form: just the GA4 Measurement ID. Empty =
 * analytics disabled. Save writes to KV; the next public page render
 * picks the new value up automatically (no Rebuild needed).
 */
import type { PluginContext } from "emdash";
import type { AnalyticsSettings } from "../types.js";
import { readSettings, writeSettings } from "../settings-store.js";
import { context, divider, header, type Block } from "./render.js";

interface BlockResponse {
  blocks: Block[];
  toast?: { message: string; type: "success" | "error" | "info" };
}

export async function buildSettings(
  ctx: PluginContext,
  toast?: { message: string; type: "success" | "error" | "info" },
): Promise<BlockResponse> {
  const s = await readSettings(ctx);

  const blocks: Block[] = [
    header("Google Analytics"),
    context(
      "Paste your GA4 Measurement ID below and click Save. Leave the field " +
        "empty to disable tracking. Changes take effect on the next public " +
        "page load — no Rebuild needed.",
    ),
    divider(),

    {
      type: "form",
      block_id: "analytics_settings_form",
      fields: [
        {
          type: "text_input",
          action_id: "ga4MeasurementId",
          label: "Measurement ID",
          placeholder: "G-XXXXXXXXXX",
          initial_value: s.ga4MeasurementId,
        },
      ],
      submit: { label: "Save settings", action_id: "save_settings" },
    },

    divider(),
    context(
      "Find your Measurement ID in Google Analytics → Admin → Data Streams → " +
        "Web → Stream details. It starts with \"G-\". After saving, verify in " +
        "your GA4 Realtime view that pageviews are flowing.",
    ),
  ];

  return { blocks, ...(toast ? { toast } : {}) };
}

/**
 * Persist the GA4 measurement ID from the submitted form. Trimmed
 * before storage. Empty values are honoured (they disable analytics).
 */
export async function handleSaveSettings(
  values: Record<string, string> | undefined,
  ctx: PluginContext,
): Promise<BlockResponse> {
  const v = values ?? {};

  const next: Partial<AnalyticsSettings> = {};
  if (typeof v.ga4MeasurementId === "string") {
    next.ga4MeasurementId = v.ga4MeasurementId.trim();
  }

  await writeSettings(next, ctx);

  const fresh = await readSettings(ctx);
  const msg = fresh.ga4MeasurementId
    ? `Settings saved. Google Analytics is now active for ${fresh.ga4MeasurementId}.`
    : "Settings saved. Google Analytics is disabled (no Measurement ID set).";

  ctx.log.info(
    `[emdash-analytics] settings updated, ga4MeasurementId="${fresh.ga4MeasurementId || "<empty>"}"`,
  );

  return buildSettings(ctx, { message: msg, type: "success" });
}
