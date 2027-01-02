import type { ParsedInput } from '@bemoje/cli/ParsedInput'

/**
 * Turns the presets of one command into the options and arguments that they stand for. A preset is a line of options
 * and arguments under a name, such as `--ext ts tsx` under the name `'ts'`. A line may name other presets with
 * `--presets`.
 */
export type PresetParser = {
  /** The line of each preset, by the name of the preset. */
  readonly lines: Readonly<Record<string, string>>
  /**
   * Adds what the presets hold to the options and arguments that the user typed.
   *
   * ```ts
   * // with the preset docs, whose line is '--ext md'
   * const input = presets.expand(parseOptions(['--presets', 'docs', '--flat'], options))
   * toArgv(input) // ['--presets', 'docs', '--ext', 'md', '--flat']
   * ```
   *
   * The options of a preset come right after the option that names it. An option that is typed after that wins, and the
   * values of a list are put together. The arguments of a preset come after the typed arguments.
   *
   * When the `input` names no preset, the default of `--presets` is used as if it were typed first.
   *
   * The `--presets` that the user typed stays in the result. A `--presets` inside a preset does not: the options of the
   * presets that it names take its place.
   *
   * An option may be hidden from the config on this command. A preset that is typed and holds such an option is an
   * error. In a preset that comes from the default, the option is left out.
   *
   * @throws When a name is no preset, when a preset cannot be parsed or names itself, and when a typed preset holds an
   * option that is hidden from the config.
   */
  expand: (input: ParsedInput) => ParsedInput
  /**
   * Parses the `line` of a preset into options and arguments. The presets that the line names are not expanded. The
   * message of an error starts with `what`, such as `'The preset docs'`.
   *
   * @throws When the line has an unknown option, a value that is not valid, more arguments than the command has, a
   * quote that is not closed, a control character, or the name of a preset that does not exist.
   */
  parse: (what: string, line: string) => ParsedInput
  /**
   * Checks every preset of the command, also a preset that is not in use. Call it in a command that should not run at
   * all while one of its presets cannot be parsed.
   *
   * @throws For the first preset that cannot be parsed or that names itself. The default of `--presets` is checked
   * first.
   */
  assertValid: () => void
}
