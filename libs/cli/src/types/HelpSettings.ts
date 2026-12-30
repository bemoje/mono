import type { ConditionalExcept } from 'type-fest'
import type { IHelp } from './IHelp'

/** The settings of the help, its properties without its methods: those given are set, the others left as they are. */
export type HelpSettings = Partial<ConditionalExcept<IHelp, (...args: never[]) => unknown>>
