/**
 * Plugin landing page — what users see when they click into "Google
 * Analytics" in the EmDash admin sidebar. Read-only summary of whether
 * tracking is active, plus a pointer to the Settings page.
 */
import type { PluginContext } from "emdash";
import { readSettings } from "../settings-store.js";
import { context, divider, header, section, type Block } from "./render.js";

interface BlockResponse {
  blocks: Block[];
}

export async function buildOverview(
  ctx: PluginContext,
): Promise<BlockResponse> {
  const s = await readSettings(ctx);

  const blocks: Block[] = [
    header("Google Analytics"),
    context(
      "Adds the Google Analytics 4 tracking snippet to every public page " +
        "— no layout-file edits.",
    ),
    divider(),

    section("Status"),
  ];

  if (s.ga4MeasurementId) {
    blocks.push(
      context(
        `Active — sending pageviews to GA4 property ${s.ga4MeasurementId}.`,
      ),
    );
  } else {
    blocks.push(
      context(
        "Not configured. Open Settings in the sidebar to add your GA4 " +
          "Measurement ID.",
      ),
    );
  }

  blocks.push(
    divider(),
    section("Where to edit"),
    context(
      "Open the Settings page in the sidebar to add or change the " +
        "Measurement ID. Changes take effect immediately on the next " +
        "public page load — no Hub Rebuild required.",
    ),
  );

  return { blocks };
}
