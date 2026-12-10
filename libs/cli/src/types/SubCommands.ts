/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Arguments } from './Arguments'
import type { Command } from '../Command'
import type { Options } from './Options'

/** The subcommands of a command, by their names */
export type SubCommands = { [name: string]: Command<Arguments, Options, any> }
