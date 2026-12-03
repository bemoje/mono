import type { RepoProgram } from './RepoProgram'
import type { RepoProgramName } from './RepoProgramName'

/** How the repo starts the programs that devkit starts, where it differs from the built-in way (`BuiltInRepoPrograms`). */
export type RepoPrograms = { readonly [Name in RepoProgramName]?: RepoProgram }
