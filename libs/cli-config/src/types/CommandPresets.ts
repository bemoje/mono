import type { PresetParser } from './PresetParser'

/**
 * The presets that one command can use: the presets that the config file has for the command, and for the commands
 * above it.
 *
 * It is a {@link PresetParser} of the lines that are in the file now: the file is read again each time a member is used.
 * With `ofLines`, it gives a parser of other lines, which reads no file. A function that works with both
 * takes a {@link PresetParser}.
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
