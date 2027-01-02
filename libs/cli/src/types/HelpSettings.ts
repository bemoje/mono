import type { ConditionalExcept } from 'type-fest'
import type { IHelp } from './IHelp'

/**
 * The settings that the help of a command can be given, such as its width. They are the properties of `IHelp` that are
 * not methods. A setting that is left out keeps its value.
 */
export type HelpSettings = Partial<ConditionalExcept<IHelp, (...args: never[]) => unknown>>
