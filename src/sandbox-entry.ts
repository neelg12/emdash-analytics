/**
 * EmDash Google Analytics — sandbox entrypoint.
 *
 * EmDash's native plugin loader imports `createPlugin` from this module
 * at runtime and calls it. The function returns a fully-resolved
 * plugin definition that:
 *
 *   1. Registers admin pages — Overview (status) and Settings (edit
 *      form for the GA4 Measurement ID).
 *   2. Routes Block Kit interactions through a single admin endpoint.
 *   3. Reads the Measurement ID from KV on every page render and, when
 *      set, injects the GA4 loader snippet into the page `<head>` via
 *      the `page:fragments` hook.
 *
 * Scope is deliberately narrow: one tracking provider (GA4), one
 * settings field (Measurement ID), no escape hatches. Forks can add
 * other providers if needed.
 */
import { definePlugin } from "emdash";
import type { PluginContext } from "emdash";
import type { AnalyticsPluginOptions, AnalyticsSettings } from "./types.js";
import { readSettings } from "./settings-store.js";
import { handleAdminInteraction } from "./admin/index.js";
import { ga4InitSnippet, ga4LoaderUrl } from "./snippets.js";

/**
 * EmDash page-fragment kinds we emit. The full union (defined in
 * emdash core's `PageFragmentContribution`) also supports `html`, but
 * we don't need it for GA4 — `external-script` + `inline-script` covers
 * Google's canonical pattern exactly.
 */
type PageFragment =
  | {
      kind: "external-script";
      placement: "head";
      src: string;
      async?: boolean;
      defer?: boolean;
      key: string;
    }
  | {
      kind: "inline-script";
      placement: "head";
      code: string;
      key: string;
    };

/**
 * Turn the current KV settings into the page fragments that should be
 * emitted on every public page. Empty / disabled = no fragments.
 *
 * When GA4 is configured, we emit Google's canonical pair:
 *
 *   <script async src="https://www.googletagmanager.com/gtag/js?id=G-…"></script>
 *   <script>
 *     window.dataLayer = window.dataLayer || [];
 *     function gtag(){dataLayer.push(arguments);}
 *     gtag('js', new Date());
 *     gtag('config', 'G-…');
 *   </script>
 *
 * Order matters: the external loader fragment comes first so it
 * appears before the inline init in the rendered HTML — matching
 * Google's documentation exactly. (Functionally async script + queue
 * works in either order, but matching the docs avoids confusing
 * anyone who diffs our output against Google's snippet.)
 */
function buildFragments(s: AnalyticsSettings): PageFragment[] {
  if (!s.ga4MeasurementId) return [];
  return [
    {
      kind: "external-script",
      placement: "head",
      src: ga4LoaderUrl(s.ga4MeasurementId),
      async: true,
      key: "analytics:ga4-loader",
    },
    {
      kind: "inline-script",
      placement: "head",
      code: ga4InitSnippet(s.ga4MeasurementId),
      key: "analytics:ga4-init",
    },
  ];
}

/**
 * Build the analytics plugin. Called by EmDash at runtime via:
 *   import { createPlugin } from "@incsub/emdash-analytics/sandbox";
 *   createPlugin(descriptor.options);
 */
export function createPlugin(_options: AnalyticsPluginOptions = {}) {
  return definePlugin({
    id: "analytics-tags",
    version: "0.1.0",
    capabilities: ["hooks.page-fragments:register"],

    hooks: {
      "plugin:activate": {
        handler: async (_event: unknown, ctx: PluginContext) => {
          const s = await readSettings(ctx);
          ctx.log.info(
            s.ga4MeasurementId
              ? `[emdash-analytics] activated — GA4 tracking ${s.ga4MeasurementId}. Edit in admin → Plugins → Google Analytics → Settings.`
              : `[emdash-analytics] activated — GA4 not configured yet. Add your Measurement ID in admin → Plugins → Google Analytics → Settings.`,
          );
        },
      },

      // Inject the GA4 loader into every public page that uses
      // <EmDashHead />. Reads KV per request so admin changes take
      // effect immediately. KV read is a single SQLite SELECT — ~1 ms,
      // negligible per render.
      "page:fragments": {
        handler: async (_event: unknown, ctx: PluginContext) => {
          const s = await readSettings(ctx);
          return buildFragments(s);
        },
      },
    },

    admin: {
      pages: [
        { path: "/settings", label: "Settings", icon: "settings" },
      ],

      // Declare the schema so EmDash knows the persisted shape. Our
      // custom Settings page does the actual rendering, but the schema
      // documents the key and lets EmDash's generic settings APIs read
      // / write it via PUT for any scripted automation later.
      settingsSchema: {
        ga4MeasurementId: {
          type: "string",
          label: "GA4 Measurement ID",
          default: "",
        },
      },
    },

    routes: {
      // Block Kit dispatcher — every admin UI interaction (page loads,
      // form submits, button clicks) flows through this one endpoint.
      // The dispatcher in admin/index.ts decodes the interaction and
      // returns the appropriate Block Kit response.
      admin: {
        handler: async (routeCtx: any) => {
          let interaction: Record<string, unknown>;
          try {
            interaction = (await routeCtx.request.json()) as Record<
              string,
              unknown
            >;
          } catch {
            interaction = (routeCtx.input ?? {}) as Record<string, unknown>;
          }
          return handleAdminInteraction(
            interaction as any,
            routeCtx as PluginContext,
          );
        },
      },
    },
  });
}

export default createPlugin;
