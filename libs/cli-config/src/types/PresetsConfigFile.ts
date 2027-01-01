import type { PresetsConfig } from './PresetsConfig'

/** Where the presets are kept: any config file whose schema has their settings is one. */
export type PresetsConfigFile = {
  load(): PresetsConfig
  update(change: (config: PresetsConfig) => PresetsConfig): PresetsConfig
}
