import type { PresetsOfLines } from './PresetsOfLines'

/** What the plugin of the presets puts on its command: the presets of the config file, read at each call. */
export type PresetsPlugin = PresetsOfLines & {
  /** the same by lines that are handed in: the file is not read */
  ofLines: (lines: Readonly<Record<string, string>>) => PresetsOfLines
}
