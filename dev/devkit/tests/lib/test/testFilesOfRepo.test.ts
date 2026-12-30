import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { loadRepoGlobs } from '../../../src/repo/config/loadRepoGlobs'
import { testFilesOfRepo } from '../../../src/lib/test/testFilesOfRepo'

describe(testFilesOfRepo.name, () => {
  it('should list the tests of the repo, and no test of the playground', async () => {
    await loadRepoGlobs()
    const files = await testFilesOfRepo()
    expect(files).toContain('dev/devkit/tests/lib/test/testFilesOfRepo.test.ts')
    expect(
      files.filter((file) => {
        return file.startsWith('dev/playground/')
      })
    ).toEqual([])
  })
})
