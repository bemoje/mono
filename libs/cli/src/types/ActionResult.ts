/**
 * What `execute()` gives for a command whose action returns `R`: the action's result, or undefined when a hook (such as
 * --help) or a validation error stopped it before the action, or when the command has no action. A command with
 * subcommands has no action: it gives what the subcommand that matched gives, so the results of them all, or undefined.
 *
 * A hook that ends the run and returns a value gives that value, whatever `R` is: this type does not know of it.
 */
export type ActionResult<Subs, R> = string extends keyof Subs
  ? Awaited<R> | undefined
  : [keyof Subs] extends [never]
    ? Awaited<R> | undefined
    : | {
          [K in keyof Subs]: Subs[K] extends {
            parseArgv: (...words: never[]) => { execute: () => Promise<infer Result> }
          }
            ? Result
            : never
        }[keyof Subs]
      | undefined
