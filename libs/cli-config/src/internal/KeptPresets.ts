import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetsSettings } from '../types/PresetsSettings'

/** The presets of a CLI: the command that took them, the config file that keeps them, and what the app says of them. */
export type KeptPresets = PresetsSettings & {
  command: ICommand
  /** there once the commands are complete */
  file: () => ConfigFile<{ presets: Record<string, string> }>
}
