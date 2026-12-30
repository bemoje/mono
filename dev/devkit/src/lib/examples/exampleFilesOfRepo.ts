import { expandGlobs } from '../../repo/files/expandGlobs'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { loadRepoGlobs } from '../../repo/config/loadRepoGlobs'

/** The example files of the repo, as paths from the root. */
export async function exampleFilesOfRepo(): Promise<string[]> {
  const { globsOf } = await loadRepoGlobs()
  return await expandGlobs(globsOf('example'), { root: getRepoRootDirpath() })
}
