import { BuiltInRepoPrograms } from './BuiltInRepoPrograms'
import type { RepoProgram } from './types/RepoProgram'
import type { RepoProgramName } from './types/RepoProgramName'
import type { RepoPrograms } from './types/RepoPrograms'

/**
 * How each program that devkit starts is started in a repo: as the `programs` of its repo.config.ts declare it, and
 * each one they do not as built in (`BuiltInRepoPrograms`).
 *
 * @param programs - The `programs` of the repo's config, as `parseRepoConfig` gives them.
 */
export function getRepoPrograms(programs: RepoPrograms = {}): Record<RepoProgramName, RepoProgram> {
  const declared = Object.entries(programs).filter(([, program]) => {
    return program !== undefined
  })
  return { ...BuiltInRepoPrograms, ...Object.fromEntries(declared) }
}
