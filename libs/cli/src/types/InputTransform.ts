import type { ICommand } from './ICommand'
import type { ParsedInput } from './ParsedInput'
import type { PluginBuilder } from './PluginBuilder'

/**
 * Changes what the user typed, before it is checked. A plugin adds one with its `PluginBuilder`, for example to let one
 * option stand for others.
 *
 * It gets the `input` and the command that the command line is for, and returns the options and the arguments to use.
 * It must not change the `input` itself: that is used as it was typed when a transform throws.
 */
export type InputTransform = (input: ParsedInput, cmd: ICommand) => ParsedInput
