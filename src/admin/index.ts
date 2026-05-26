/**
 * Block Kit interaction dispatcher.
 *
 * EmDash's plugin admin route funnels every interaction — page loads,
 * form submits, button clicks — through a single endpoint. This module
 * decodes the interaction and routes to the right handler.
 *
 * Same pattern the contact-form plugin uses.
 */
import type { PluginContext } from "emdash";
import { buildOverview } from "./overview.js";
import { buildSettings, handleSaveSettings } from "./settings.js";

interface AdminInteraction {
  type: string;
  page?: string;
  action_id?: string;
  values?: Record<string, string>;
}

export async function handleAdminInteraction(
  interaction: AdminInteraction,
  ctx: PluginContext,
): Promise<unknown> {
  const { type, page, action_id, values } = interaction;

  // ─── Page loads ──────────────────────────────────────────────────
  if (type === "page_load") {
    if (page === "/settings") return buildSettings(ctx);
    // Plugin root — varies by EmDash version, accept any of these.
    if (!page || page === "/" || page === "") return buildOverview(ctx);
    return { blocks: [] };
  }

  // ─── Form submissions ────────────────────────────────────────────
  if (type === "form_submit" && action_id === "save_settings") {
    return handleSaveSettings(values, ctx);
  }

  // ─── Fallback ────────────────────────────────────────────────────
  return { blocks: [] };
}
