import { REPO_GLOBS } from './repoGlobs'
import { TEST_READS } from './testReads'
import { describe } from 'vitest'
import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import upath from 'upath'

/** The declarations against the repo as it is: this test reads the files they name while it runs. */
describe('TEST_READS', () => {
  const root = getRepoRootDirpath()

  it('should name test files that are there, each one a test file of vitest', async () => {
    const testFiles = new Set(await expandGlobs(REPO_GLOBS.testFiles, { root }))
    for (const testFile of Object.keys(TEST_READS)) {
      expect(fs.existsSync(upath.join(root, testFile)), testFile).toBe(true)
      expect(testFiles.has(testFile), testFile).toBe(true)
    }
  })

  it('should name no test file but in a declaration of the whole repo: an edge to a test carries on to what it reads', async () => {
    for (const [testFile, globs] of Object.entries(TEST_READS)) {
      if (globs.includes('**/*')) {
        continue
      }
      const tests = (await expandGlobs(globs, { root })).filter((file) => file.endsWith('.test.ts'))
      expect(tests, testFile).toEqual([])
    }
  }, 60_000)

  it('should have every glob name a file of the repo', async () => {
    for (const [testFile, globs] of Object.entries(TEST_READS)) {
      for (const glob of globs.filter((one) => !one.startsWith('!'))) {
        expect((await expandGlobs([glob], { root })).length, `${testFile}: ${glob}`).toBeGreaterThan(0)
      }
    }
  }, 60_000)
})
