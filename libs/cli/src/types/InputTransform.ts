import type { ICommand } from './ICommand'
import type { ParsedInput } from './ParsedInput'

/**
 * Changes what the user typed before it is checked, as a plugin does that lets one option stand for others. It gets the
 * `input` and the command that the command line is for, and returns the options and the arguments to use in place of
 * those of the `input`.
 */
export type InputTransform = (input: ParsedInput, cmd: ICommand) => ParsedInput
