import type { PresetsByLines } from './PresetsByLines'

/**
 * The presets that one command can use, with what `config check` needs to tell which runs of the command a mistake
 * stops.
 */
export type PresetView = PresetsByLines & {
  /** The key of the command in the config, such as `'app search'`. */
  key: string
  /**
   * The key of the command that each preset is saved for, by the name of the preset. It is this command or a command
   * above it.
   */
  commandKeys: Readonly<Record<string, string>>
  /** The names in the default of `--presets`, as the section of the command sets it. */
  namesByDefault: readonly string[]
  /** Whether the command checks all its presets each time it runs. */
  isParsingAll: boolean
}
