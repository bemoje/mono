import type { GivenOption } from '@bemoje/cli/GivenOption'

/**
 * The presets of a command, by their lines. A preset is read where it is named, as if its words were typed on the
 * command, and may name others.
 */
export type PresetsOfLines = {
  /** the line of each preset, by its name */
  readonly lines: Readonly<Record<string, string>>
  /**
   * The options given, each that names presets followed by what those hold. When none names any, those that the default
   * of `--presets` names come first. The names that are given stay; those in a preset are replaced by what they name.
   * Throws for a name that is no preset, for a preset that cannot be read and for one that names itself. Of an option
   * that is hidden from the config on the command, what that default brings is left out, and a preset that is given and
   * holds it throws.
   */
  expand: (given: readonly GivenOption[]) => GivenOption[]
  /** the options of a line as it is written, names of presets kept. Errors begin with `what` */
  read: (what: string, line: string) => GivenOption[]
  /** throws for the first preset that cannot be read with what it names, those of the default first */
  assertValid: () => void
}
