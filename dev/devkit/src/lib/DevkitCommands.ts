import type { cli } from '../cli'

/** The commands of devkit, each with the types of its arguments and options. */
export type DevkitCommands = (typeof cli)['commands']
