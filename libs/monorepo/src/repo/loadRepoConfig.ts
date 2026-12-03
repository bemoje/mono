import type { RepoConfig } from './defineRepoConfig'
import { findRepoConfig } from './findRepoConfig'

/**
 * Loads the repo.config.ts in the root of a repo (`defineRepoConfig`), which it has to have: `findRepoConfig`, and an
 * error that says what the file is for when there is none.
 *
 * @param root - The repo root, absolute.
 * @throws {Error} When the root has no repo.config.ts, or it has no default export with `tools`.
 */
export async function loadRepoConfig(root: string): Promise<RepoConfig> {
  const config = await findRepoConfig(root)
  if (!config) {
    throw new Error(
      `There is no repo.config.ts in the root of the repo (${root}). It says for each tool the files it works on, the ignore files it honours and the files that decide its result (defineRepoConfig of @bemoje/monorepo).`
    )
  }
  return config
}
