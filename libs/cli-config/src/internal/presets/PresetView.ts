import type { PresetsByLines } from './PresetsByLines'

/** The presets as one command has them, as they are written in the config. */
export type PresetView = PresetsByLines & {
  key: string
  /** the key of the command that each preset is of, by its name */
  holders: Readonly<Record<string, string>>
  /** the default of `--presets` of the command, and the key of the part that has it */
  byDefault?: { key: string; names: readonly string[] }
  /** whether the command reads every preset as it runs */
  isReadingAll: boolean
}
