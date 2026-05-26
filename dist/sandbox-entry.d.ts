import * as emdash from 'emdash';
import { A as AnalyticsPluginOptions } from './types-B5GZEowP.js';

/**
 * Build the analytics plugin. Called by EmDash at runtime via:
 *   import { createPlugin } from "@incsub/emdash-analytics/sandbox";
 *   createPlugin(descriptor.options);
 */
declare function createPlugin(_options?: AnalyticsPluginOptions): emdash.ResolvedPlugin<emdash.PluginStorageConfig>;

export { createPlugin, createPlugin as default };
