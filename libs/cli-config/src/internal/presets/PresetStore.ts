import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetSections } from './PresetSections'
import type { PresetsSettings } from '../../types/PresetsSettings'

/** Reads and changes the presets in the config file of an app. */
export type PresetStore = {
  /** What the app adds to its presets. It is empty when the app passed `true`. */
  settings: PresetsSettings
  /** Whether the command takes presets, so that the config can hold presets for it. */
  accepts: (cmd: ICommand) => boolean
  /**
   * Whether the command has the options `--presets` and `--save-preset`. It has them when it takes presets and has no
   * subcommands.
   */
  hasOptions: (cmd: ICommand) => boolean
  /** Lists the commands that take presets, the root first. */
  acceptingCommands: () => readonly ICommand[]
  /**
   * Reads the presets of every command from the file, and writes nothing.
   *
   * @throws When the config has a mistake that belongs to no command, or a mistake in the presets that `cmd` can use.
   * Without `cmd`, a mistake in any preset counts.
   */
  read: (cmd?: ICommand) => PresetSections
  /**
   * Saves what `change` returns as the presets of the config.
   *
   * @throws When the config has a mistake in the presets or a mistake that belongs to no command. While the config is
   * from an earlier version of the app, every mistake counts.
   */
  update: (change: (sections: PresetSections) => PresetSections) => void
  /**
   * Reads the default of `--presets` in the section of the command itself, as it is written. It is undefined for a
   * command without that option.
   */
  writtenDefaultOf: (cmd: ICommand) => unknown
}
