/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Arguments } from './Arguments'
import type { Command } from '../Command'
import type { Options } from './Options'

/** Result of parsing command-line input, including arguments, options, triggered actions, and execution method */
export type SubCommands = { [name: string]: Command<Arguments, Options, any> }
