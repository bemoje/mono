import type { Simplify } from 'type-fest'

/** Adds one option to the type `O` of the options of a command. The value of the option may be undefined. */
export type WithOption<O, Name extends string, Value> = Simplify<{ [K in Name]?: Value } & Omit<O, Name>>
