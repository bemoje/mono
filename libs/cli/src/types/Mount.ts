import type { Arguments } from './Arguments'
import type { Command } from '../Command'
import type { Options } from './Options'
import type { Plugins } from './Plugins'
import type { SubCommands } from './SubCommands'

/** What a plugin is handed to mount its object on the command, as `plugins.<name>`, typed with it. */
export type Mount<A extends Arguments, O extends Options, S extends SubCommands, P extends Plugins> = <
  Name extends string,
  Plugin extends object,
>(
  name: Name,
  plugin: Plugin
) => Command<A, O, S, P & { [K in Name]: Plugin }>
