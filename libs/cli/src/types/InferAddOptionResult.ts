import type { Arguments } from './Arguments'
import type { Command } from '../Command'
import type { Options } from './Options'
import type { Simplify } from 'type-fest'
import type { SubCommands } from './SubCommands'

/** Helper type to infer the resulting Command type after adding an option with specific options */
export type InferAddOptionResult<
  A extends Arguments,
  O extends Options,
  NewOptions extends Options,
  Subs extends SubCommands,
> = Command<A, Simplify<O & NewOptions>, Subs>
