import type { ParsedInput } from '@bemoje/cli/ParsedInput'

/**
 * The presets of a command, by their lines. A preset is read where it is named, as if its words were typed on the
 * command, and may name others.
 */
export type PresetsOfLines = {
  /** the line of each preset, by its name */
  readonly lines: Readonly<Record<string, string>>
  /**
   * The options of the `input`, each that names presets followed by the options those hold, and its arguments, followed
   * by those that the presets hold. When no option names a preset, those that the default of `--presets` names are read,
   * and their options come first. The names that are given stay; those in a preset are replaced by what they name.
   * Throws for a name that is no preset, for a preset that cannot be read and for one that names itself. Of an option
   * that is hidden from the config on the command, what that default brings is left out, and a preset that is given and
   * holds it throws.
   */
  expand: (input: ParsedInput) => ParsedInput
  /** the options and arguments of a line as it is written, names of presets kept. Errors begin with `what` */
  read: (what: string, line: string) => ParsedInput
  /** throws for the first preset that cannot be read with what it names, those of the default first */
  assertValid: () => void
}
