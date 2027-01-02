import type { Trim } from 'type-fest'

/**
 * Gets the name out of what a subcommand is added by: `'s | search'` gives `'search'`. Each alias stands before the
 * name, followed by a `|`.
 */
export type SubcommandNameOf<Spec extends string> = Spec extends `${string}|${infer Rest}`
  ? SubcommandNameOf<Rest>
  : Trim<Spec>
