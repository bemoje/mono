import type { Command } from '../../Command'

/** A command of any type. Use it where the types of its arguments, options, subcommands and plugins do not matter. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyCommand = Command<any, any, any, any>
