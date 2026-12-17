import type { cli } from '../cli'

/** The commands of devkit, each with the types of its arguments and options (`RunContextOf` takes one). */
export type DevkitCommands = (typeof cli)['commands']
