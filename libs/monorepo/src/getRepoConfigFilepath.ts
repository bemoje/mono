import { RepoRootFile } from './RepoRootFile'
import upath from 'upath'

/**
 * The path of the repo.config.ts of a repo (`defineRepoConfig`), which is in its root.
 *
 * @param root - The repo root.
 */
export function getRepoConfigFilepath(root: string): string {
  return upath.join(root, RepoRootFile.repoConfig)
}
