import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { Presets } from '../Presets'
import type { PresetsConfig } from '../types/PresetsConfig'
import type { PresetsSettings } from '../types/PresetsSettings'

/** The presets with the config file that keeps them, and what the app says of them. */
export type KeptPresets = PresetsSettings & {
  presets: Presets
  /** for some apps there only once their commands are complete */
  file: () => ConfigFile<PresetsConfig>
}
