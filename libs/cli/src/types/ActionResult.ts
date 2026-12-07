import type { SubCommands } from './SubCommands'

/**
 * What `execute()` gives for a command whose action returns `R`: the action's result, or undefined when a hook (such as
 * --help) or a validation error stopped it before the action, or when the command has no action. A command with
 * subcommands gives `unknown`: the subcommand that matched has a result type of its own.
 *
 * A hook that ends the run and returns a value gives that value, whatever `R` is: this type does not know of it.
 */
export type ActionResult<Subs extends SubCommands, R> = string extends keyof Subs
  ? Awaited<R> | undefined
  : [keyof Subs] extends [never]
    ? Awaited<R> | undefined
    : unknown
