import type { PresetParser } from './PresetParser'

/** The presets of a command as the config file has them, read at each call. */
export type CommandPresets = PresetParser & {
  /** the same by lines that are handed in: the file is not read */
  ofLines: (lines: Readonly<Record<string, string>>) => PresetParser
}
