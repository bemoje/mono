import type { ICommand } from '@bemoje/cli/ICommand'
import type { ParsedInput } from '@bemoje/cli/ParsedInput'

/**
 * What an app adds to the presets in its config: a hint for an error, and checks of its own. Each function gets the
 * command that the preset is used on.
 */
export type PresetsSettings = {
  /**
   * Gives a hint for a preset that cannot be parsed, such as the new name of an option that was renamed. The hint is
   * the last line of the error. The `item` is the flag or the argument that the error is about.
   */
  hintFor?: (item: string, cmd: ICommand) => string | undefined
  /** Checks the options and arguments of a preset before it is saved. Throw an error to stop that. */
  assertSavable?: (input: ParsedInput, cmd: ICommand) => void
  /**
   * Checks the values of a saved preset for `config check`, which lists the message of an error that this throws.
   * Nothing else calls it, so check the values in the action of the command too.
   */
  assertValues?: (input: ParsedInput, cmd: ICommand) => void
  /**
   * Tells `config check` what a preset that cannot be parsed stops: every run of the command, or only the runs that use
   * the preset.
   *
   * Return true for a command whose action checks all its presets each time it runs. This setting checks nothing itself.
   */
  parsesEveryPreset?: (cmd: ICommand) => boolean
}
