import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetSections } from './PresetSections'
import type { PresetsSettings } from '../../types/PresetsSettings'

/** The presets in the config of a CLI, and what the app says of them. */
export type PresetStore = {
  settings: PresetsSettings
  /** whether the command takes presets */
  accepts: (cmd: ICommand) => boolean
  /** whether it has `--presets` and `--save-preset`: one that takes presets and has no subcommands */
  hasOptions: (cmd: ICommand) => boolean
  /** the commands that take presets, the root first */
  acceptingCommands: () => readonly ICommand[]
  /**
   * Those of every command, which writes nothing. Throws for a mistake in those that `cmd` has, in any without `cmd`,
   * and for one of no command.
   */
  read: (cmd?: ICommand) => PresetSections
  /** writes what `change` makes of them: not over such a mistake, nor while a config of an earlier shape has any */
  update: (change: (sections: PresetSections) => PresetSections) => void
  /** the default of `--presets` in the part of the command, as it is written: none without the option */
  writtenDefaultOf: (cmd: ICommand) => unknown
}
