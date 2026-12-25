import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { loadRepoGlobs } from '@bemoje/monorepo/loadRepoGlobs'
import { testFilesOfRepo } from '../lib/test/testFilesOfRepo'

describe(testFilesOfRepo.name, () => {
  it('should list the tests of the repo, and no test of the playground', async () => {
    await loadRepoGlobs()
    const files = await testFilesOfRepo()
    expect(files).toContain('apps/devkit/src/tests/testFilesOfRepo.test.ts')
    expect(
      files.filter((file) => {
        return file.startsWith('apps/playground/')
      })
    ).toEqual([])
  })
})
