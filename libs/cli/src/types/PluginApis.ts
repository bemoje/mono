import type { PluginBuilder } from './PluginBuilder'

/**
 * What the plugins of a command offer to other code: one object for each plugin, by its name. A plugin puts it there
 * with its `PluginBuilder`.
 */
export type PluginApis = { [name: string]: object }
