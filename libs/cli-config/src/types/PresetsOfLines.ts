import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'

/**
 * The presets of a CLI, by their lines. A preset is read where it is named, as if its words were typed there, and may
 * name others.
 */
export type PresetsOfLines = {
  /** the line of each preset, by its name */
  readonly lines: Readonly<Record<string, string>>
  /**
   * The options given, each that names presets followed by what those hold. When none names any, those that the default
   * of `--presets` names come first. The names that are given stay; those in a preset are replaced by what they name.
   * Throws for a name that is no preset, for a preset that cannot be read and for one that names itself. `taking` is the
   * command that takes the command line, when it is one below that of the presets: its default of `--presets` counts.
   * Of an option that is hidden from the config there, what that default brings is left out, and a preset that is given
   * and holds it throws.
   */
  expand: (given: readonly GivenOption[], taking?: ICommand) => GivenOption[]
  /** the options of a line as it is written, names of presets kept. Errors begin with `what` */
  read: (what: string, line: string) => GivenOption[]
  /** throws for the first preset that cannot be read with what it names, those of the default first */
  assertValid: () => void
}
