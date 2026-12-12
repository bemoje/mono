// The @reads lines of every test, and each file they name
// @reads **/*

import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { describe } from 'vitest'
import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { loadRepoGlobs } from '../lib/repoGlobs'
import os from 'node:os'
import { readTestReads } from '../lib/testReads'
import { repoGlobsOf } from '../lib/repoGlobs'
import upath from 'upath'

describe(readTestReads.name, () => {
  describe('on a repo of its own', () => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'read-test-reads-')))
    afterAll(() => {
      return fs.removeSync(root)
    })
    fs.outputFileSync(upath.join(root, 'src/reads.test.ts'), '// what it reads\n// @reads a.json\n// @reads b/*\n')
    fs.outputFileSync(upath.join(root, 'src/reads.spec.ts'), '// @reads a.json\n')
    fs.outputFileSync(upath.join(root, 'src/whole.test.ts'), '// @reads **/*\n')
    fs.outputFileSync(upath.join(root, 'src/plain.test.ts'), "import 'vitest'\n")
    const tests = ['src/**/*.{test,spec}.ts']
    const notTests = ['!src/**/*.{test,spec}.ts']

    it('should give each test, a spec as a test, its globs: without the tests unless it reads the whole repo, and without what git ignores', async () => {
      expect(await readTestReads(root, tests, notTests, ['!**/dist/**'])).toEqual({
        testReads: {
          'src/reads.spec.ts': ['a.json', ...notTests, '!**/dist/**'],
          'src/reads.test.ts': ['a.json', 'b/*', ...notTests, '!**/dist/**'],
          'src/whole.test.ts': ['**/*', '!**/dist/**'],
        },
        problems: [],
      })
    })

    it('should give the problem of an @reads line that cannot be read, naming the test, and go on', async () => {
      fs.outputFileSync(upath.join(root, 'src/broken.test.ts'), '// @reads\n')
      try {
        const { testReads, problems } = await readTestReads(root, tests, notTests, [])
        expect(Object.keys(testReads)).toEqual(['src/reads.spec.ts', 'src/reads.test.ts', 'src/whole.test.ts'])
        expect(
          problems.map(({ message }) => {
            return message
          })
        ).toEqual([
          'src/broken.test.ts: line 1: an @reads line names the globs of the files the test reads, and this one names none. It is left out.',
        ])
      } finally {
        fs.removeSync(upath.join(root, 'src/broken.test.ts'))
      }
    })
  })

  /** The declarations of this repo, against the repo as it is: every test file's lines were read when the run started. */
  describe('on this repo', () => {
    const root = getRepoRootDirpath()
    beforeAll(() => {
      return loadRepoGlobs(root)
    })

    it('should find no problem in the @reads lines of this repo', () => {
      expect(repoGlobsOf(root).problems).toEqual([])
    })

    it('should find the tests that read the repo', () => {
      expect(Object.keys(repoGlobsOf(root).testReads).length).toBeGreaterThan(20)
    })

    it('should name no test file but in a declaration of the whole repo: an edge to a test carries on to what it reads', async () => {
      for (const [testFile, globs] of Object.entries(repoGlobsOf(root).testReads)) {
        if (globs.includes('**/*')) {
          continue
        }
        const tests = (await expandGlobs(globs, { root })).filter((file) => {
          return file.endsWith('.test.ts')
        })
        expect(tests, testFile).toEqual([])
      }
    }, 60_000)

    it('should have every glob of an @reads line name a file of the repo', async () => {
      const { gitIgnored, testReads } = repoGlobsOf(root)
      for (const [testFile, globs] of Object.entries(testReads)) {
        for (const glob of globs.filter((one) => {
          return !one.startsWith('!')
        })) {
          expect(
            (await expandGlobs([glob, ...gitIgnored], { root })).length,
            `${testFile}: ${glob}`
          ).toBeGreaterThan(0)
        }
      }
    }, 60_000)
  })
})
