import type { ConditionalExcept } from 'type-fest'
import type { IHelp } from './IHelp'

/** The settings of a `Help`, its properties without its methods: those given are set (`setHelpSettings`). */
export type HelpSettings = Partial<ConditionalExcept<IHelp, (...args: never[]) => unknown>>
