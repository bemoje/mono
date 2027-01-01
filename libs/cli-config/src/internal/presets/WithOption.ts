import type { Simplify } from 'type-fest'

/** The options of a command with one more that may be left out, as adding it types them. */
export type WithOption<O, Name extends string, Value> = Simplify<{ [K in Name]?: Value } & Omit<O, Name>>
