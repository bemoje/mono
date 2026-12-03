import type { ConfigProblem } from '../workspace/ConfigProblem'
import type { RepoConfig } from './defineRepoConfig'
import { findRepoConfig } from './findRepoConfig'

/**
 * Loads the repo.config.ts in the root of a repo (`defineRepoConfig`), which it has to have: `findRepoConfig`, with
 * what devkit can take of it and the problems of what it cannot, and an error that says what the file is for when
 * there is none. A repo without one is no config that is wrong, but no repo that devkit's tasks can serve.
 *
 * @param root - The repo root, absolute.
 * @throws {Error} When the root has no repo.config.ts. Never for what the file says.
 */
export async function loadRepoConfig(root: string): Promise<{ config: RepoConfig; problems: ConfigProblem[] }> {
  const found = await findRepoConfig(root)
  if (!found) {
    throw new Error(
      `There is no repo.config.ts in the root of the repo (${root}). It says for each tool the files it works on, the ignore files it honours and the files that decide its result (defineRepoConfig of @bemoje/monorepo).`
    )
  }
  return found
}
