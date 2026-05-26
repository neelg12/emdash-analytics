// src/index.ts
function analyticsPlugin(options = {}) {
  return {
    id: "analytics-tags",
    version: "0.1.0",
    // Native format is required because we ship admin pages + a Block
    // Kit route handler (settings UI). Sandboxed plugins can't ship
    // those.
    format: "native",
    entrypoint: "@incsub/emdash-analytics/sandbox",
    options
  };
}
export {
  analyticsPlugin
};
