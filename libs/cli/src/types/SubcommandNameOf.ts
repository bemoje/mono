import type { Trim } from 'type-fest'

/**
 * The name of a subcommand as it is added: alone, or after its aliases, each before a `|`. `'s | search'` is `'search'`.
 */
export type SubcommandNameOf<Spec extends string> = Spec extends `${string}|${infer Rest}`
  ? SubcommandNameOf<Rest>
  : Trim<Spec>
