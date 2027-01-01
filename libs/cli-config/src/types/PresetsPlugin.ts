import type { PresetsOfLines } from './PresetsOfLines'

/** The presets of a command as the config file has them, read at each call. */
export type PresetsPlugin = PresetsOfLines & {
  /** the same by lines that are handed in: the file is not read */
  ofLines: (lines: Readonly<Record<string, string>>) => PresetsOfLines
}
