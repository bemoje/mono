import type { ConfigSetting } from '../../types/ConfigSetting'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetsOfLines } from '../../types/PresetsOfLines'
import type { PresetsSettings } from '../../types/PresetsSettings'

/** The presets of a CLI: the command that took them, their lines in the config, and what the app says of them. */
export type KeptPresets = PresetsSettings & {
  command: ICommand
  /** the line of each preset by its name */
  setting: ConfigSetting<Record<string, string>>
  /**
   * the default of `--presets` in the config file, as it is written, of the part of the command and of each command
   * below it, by the keys of those
   */
  writtenDefaults: () => { key: string; written: unknown }[]
  ofLines: (lines: Readonly<Record<string, string>>) => PresetsOfLines
}
