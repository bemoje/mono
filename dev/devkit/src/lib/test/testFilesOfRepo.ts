import { expandGlobs } from '../../repo/files/expandGlobs'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { loadRepoGlobs } from '../../repo/config/loadRepoGlobs'

/** The test files of the repo that are on disk, from the root with forward slashes: those of `tools.vitest.tests`, the files vitest runs. */
export async function testFilesOfRepo(): Promise<string[]> {
  return await expandGlobs((await loadRepoGlobs()).tests.files, { root: getRepoRootDirpath() })
}
