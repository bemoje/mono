import type { PresetParser } from './PresetParser'

/**
 * The presets that one command can use: the presets that the config file has for the command, and for the commands
 * above it. The file is read again each time a member is used, except for `ofLines`.
 */
export type CommandPresets = PresetParser & {
  /**
   * Does the same with `lines` that you pass, without reading the file. Use it to read the file once for several calls,
   * such as in a prompt.
   *
   * ```ts
   * const parser = presets.ofLines(presets.lines)
   * ```
   */
  ofLines: (lines: Readonly<Record<string, string>>) => PresetParser
}
