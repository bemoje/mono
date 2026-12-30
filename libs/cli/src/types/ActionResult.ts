import type { HasSubcommands } from '../lib/internal/HasSubcommands'

/**
 * What running a parsed command line gives for a command whose action returns `R`: the action's result, or undefined
 * when a middleware ended the run before the action, or when the command has no action. A command with subcommands has
 * no action: it gives what the subcommand that matched gives, so the results of them all, or undefined.
 *
 * The action of an option (such as --help) runs in place of the action and gives what it returns, whatever `R` is: this
 * type does not know of it.
 */
export type ActionResult<Subs, R> =
  HasSubcommands<Subs> extends true
    ? | {
          [K in keyof Subs]: Subs[K] extends {
            parseArgv: (...words: never[]) => { execute: () => Promise<infer Result> }
          }
            ? Result
            : never
        }[keyof Subs]
      | undefined
    : Awaited<R> | undefined
