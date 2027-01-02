import type { Arguments } from '../../types/Arguments'
import type { Command } from '../../Command'
import type { Options } from '../../types/Options'
import type { PluginApis } from '../../types/PluginApis'
import type { Simplify } from 'type-fest'
import type { SubCommands } from '../../types/SubCommands'

/** The type of a command after `NewOptions` are added to its options. */
export type InferAddOptionResult<
  A extends Arguments,
  O extends Options,
  NewOptions extends Options,
  Subs extends SubCommands,
  P extends PluginApis,
> = Command<A, Simplify<O & NewOptions>, Subs, P>
