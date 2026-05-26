// src/sandbox-entry.ts
import { definePlugin } from "emdash";

// src/types.ts
var SETTINGS_PREFIX = "settings:";
var DEFAULT_SETTINGS = {
  ga4MeasurementId: ""
};

// src/settings-store.ts
async function readSettings(ctx) {
  const keys = Object.keys(DEFAULT_SETTINGS);
  const values = await Promise.all(
    keys.map((k) => ctx.kv.get(`${SETTINGS_PREFIX}${k}`))
  );
  const result = { ...DEFAULT_SETTINGS };
  keys.forEach((key, i) => {
    const v = values[i];
    if (typeof v === "string") result[key] = v;
  });
  return result;
}
async function writeSettings(next, ctx) {
  const entries = Object.entries(next).filter(
    (entry) => typeof entry[1] === "string"
  );
  await Promise.all(
    entries.map(([k, v]) => ctx.kv.set(`${SETTINGS_PREFIX}${k}`, v))
  );
}

// src/admin/render.ts
function header(text) {
  return { type: "header", text };
}
function section(text) {
  return { type: "section", text };
}
function divider() {
  return { type: "divider" };
}
function context(text) {
  return { type: "context", text };
}

// src/admin/overview.ts
async function buildOverview(ctx) {
  const s = await readSettings(ctx);
  const blocks = [
    header("Google Analytics"),
    context(
      "Adds the Google Analytics 4 tracking snippet to every public page \u2014 no layout-file edits."
    ),
    divider(),
    section("Status")
  ];
  if (s.ga4MeasurementId) {
    blocks.push(
      context(
        `Active \u2014 sending pageviews to GA4 property ${s.ga4MeasurementId}.`
      )
    );
  } else {
    blocks.push(
      context(
        "Not configured. Open Settings in the sidebar to add your GA4 Measurement ID."
      )
    );
  }
  blocks.push(
    divider(),
    section("Where to edit"),
    context(
      "Open the Settings page in the sidebar to add or change the Measurement ID. Changes take effect immediately on the next public page load \u2014 no Hub Rebuild required."
    )
  );
  return { blocks };
}

// src/admin/settings.ts
async function buildSettings(ctx, toast) {
  const s = await readSettings(ctx);
  const blocks = [
    header("Google Analytics"),
    context(
      "Paste your GA4 Measurement ID below and click Save. Leave the field empty to disable tracking. Changes take effect on the next public page load \u2014 no Rebuild needed."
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
          initial_value: s.ga4MeasurementId
        }
      ],
      submit: { label: "Save settings", action_id: "save_settings" }
    },
    divider(),
    context(
      'Find your Measurement ID in Google Analytics \u2192 Admin \u2192 Data Streams \u2192 Web \u2192 Stream details. It starts with "G-". After saving, verify in your GA4 Realtime view that pageviews are flowing.'
    )
  ];
  return { blocks, ...toast ? { toast } : {} };
}
async function handleSaveSettings(values, ctx) {
  const v = values ?? {};
  const next = {};
  if (typeof v.ga4MeasurementId === "string") {
    next.ga4MeasurementId = v.ga4MeasurementId.trim();
  }
  await writeSettings(next, ctx);
  const fresh = await readSettings(ctx);
  const msg = fresh.ga4MeasurementId ? `Settings saved. Google Analytics is now active for ${fresh.ga4MeasurementId}.` : "Settings saved. Google Analytics is disabled (no Measurement ID set).";
  ctx.log.info(
    `[emdash-analytics] settings updated, ga4MeasurementId="${fresh.ga4MeasurementId || "<empty>"}"`
  );
  return buildSettings(ctx, { message: msg, type: "success" });
}

// src/admin/index.ts
async function handleAdminInteraction(interaction, ctx) {
  const { type, page, action_id, values } = interaction;
  if (type === "page_load") {
    if (page === "/settings") return buildSettings(ctx);
    if (!page || page === "/" || page === "") return buildOverview(ctx);
    return { blocks: [] };
  }
  if (type === "form_submit" && action_id === "save_settings") {
    return handleSaveSettings(values, ctx);
  }
  return { blocks: [] };
}

// src/snippets.ts
var GTAG_LOADER_BASE = "https://www.googletagmanager.com/gtag/js";
function jsLiteral(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
function ga4LoaderUrl(measurementId) {
  return `${GTAG_LOADER_BASE}?id=${encodeURIComponent(measurementId)}`;
}
function ga4InitSnippet(measurementId) {
  const id = jsLiteral(measurementId);
  return `window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', ${id});`;
}

// src/sandbox-entry.ts
function buildFragments(s) {
  if (!s.ga4MeasurementId) return [];
  return [
    {
      kind: "external-script",
      placement: "head",
      src: ga4LoaderUrl(s.ga4MeasurementId),
      async: true,
      key: "analytics:ga4-loader"
    },
    {
      kind: "inline-script",
      placement: "head",
      code: ga4InitSnippet(s.ga4MeasurementId),
      key: "analytics:ga4-init"
    }
  ];
}
function createPlugin(_options = {}) {
  return definePlugin({
    id: "analytics-tags",
    version: "0.1.0",
    capabilities: ["hooks.page-fragments:register"],
    hooks: {
      "plugin:activate": {
        handler: async (_event, ctx) => {
          const s = await readSettings(ctx);
          ctx.log.info(
            s.ga4MeasurementId ? `[emdash-analytics] activated \u2014 GA4 tracking ${s.ga4MeasurementId}. Edit in admin \u2192 Plugins \u2192 Google Analytics \u2192 Settings.` : `[emdash-analytics] activated \u2014 GA4 not configured yet. Add your Measurement ID in admin \u2192 Plugins \u2192 Google Analytics \u2192 Settings.`
          );
        }
      },
      // Inject the GA4 loader into every public page that uses
      // <EmDashHead />. Reads KV per request so admin changes take
      // effect immediately. KV read is a single SQLite SELECT — ~1 ms,
      // negligible per render.
      "page:fragments": {
        handler: async (_event, ctx) => {
          const s = await readSettings(ctx);
          return buildFragments(s);
        }
      }
    },
    admin: {
      pages: [
        { path: "/settings", label: "Settings", icon: "settings" }
      ],
      // Declare the schema so EmDash knows the persisted shape. Our
      // custom Settings page does the actual rendering, but the schema
      // documents the key and lets EmDash's generic settings APIs read
      // / write it via PUT for any scripted automation later.
      settingsSchema: {
        ga4MeasurementId: {
          type: "string",
          label: "GA4 Measurement ID",
          default: ""
        }
      }
    },
    routes: {
      // Block Kit dispatcher — every admin UI interaction (page loads,
      // form submits, button clicks) flows through this one endpoint.
      // The dispatcher in admin/index.ts decodes the interaction and
      // returns the appropriate Block Kit response.
      admin: {
        handler: async (routeCtx) => {
          let interaction;
          try {
            interaction = await routeCtx.request.json();
          } catch {
            interaction = routeCtx.input ?? {};
          }
          return handleAdminInteraction(
            interaction,
            routeCtx
          );
        }
      }
    }
  });
}
var sandbox_entry_default = createPlugin;
export {
  createPlugin,
  sandbox_entry_default as default
};
