import type { PresetsByLines } from './PresetsByLines'

/** The presets as one command has them, as they are written in the config. */
export type PresetView = PresetsByLines & {
  key: string
  /** the key of the command that each preset is of, by its name */
  commandKeys: Readonly<Record<string, string>>
  /** the names of the default of `--presets` that the part of the command sets */
  namesByDefault: readonly string[]
  /** whether the command reads every preset as it runs */
  isParsingAll: boolean
}
