import { testFilesOfRepo } from './testFilesOfRepo'

/**
 * The files that are tests of the repo (`testFilesOfRepo`). The import graph holds every test on disk, also those of
 * the playground and of what git ignores, which vitest never runs, and a deleted test is in the changes: none of them
 * is to be selected.
 */
export async function onlyTestsOfRepo(files: readonly string[]): Promise<string[]> {
  const tests = new Set(await testFilesOfRepo())
  return files.filter((file) => {
    return tests.has(file)
  })
}
