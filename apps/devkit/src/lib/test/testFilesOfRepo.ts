import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { loadRepoGlobs } from '@bemoje/monorepo/loadRepoGlobs'

/** The test files of the repo that are on disk, from the root with forward slashes: those of `tools.vitest.tests`, the files vitest runs. */
export async function testFilesOfRepo(): Promise<string[]> {
  return await expandGlobs((await loadRepoGlobs()).tests.files, { root: getRepoRootDirpath() })
}
