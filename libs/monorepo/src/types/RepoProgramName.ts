import type { BuiltInRepoPrograms } from '../BuiltInRepoPrograms'

/** The name of a program that devkit starts (`BuiltInRepoPrograms`). */
export type RepoProgramName = keyof typeof BuiltInRepoPrograms
