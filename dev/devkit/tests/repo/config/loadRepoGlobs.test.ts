import type { RepoGlobs } from '../../../src/repo/config/RepoGlobs'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { loadRepoGlobs } from '../../../src/repo/config/loadRepoGlobs'
import { vi } from 'vitest'

vi.mock('../../../src/repo/config/readTestReads', () => {
  return {
    readTestReads: async () => {
      return { testReads: {}, problems: [] }
    },
  }
})

describe(loadRepoGlobs.name, () => {
  it('should run every test for a change in the config of vitest, a tsconfig, or what every tool depends on', async () => {
    const { tests, problems } = await loadRepoGlobs()
    expect(problems).toEqual([])
    expect(tests.config).toEqual(
      expect.arrayContaining([
        'vitest.config.ts',
        'tsconfig.json',
        'tsconfig.paths.json',
        '.gitignore',
        'repo.config.ts',
        'package.json',
        'yarn.lock',
      ])
    )
  })

  it('should give the globs of the repo', () => {
    expectTypeOf(loadRepoGlobs).returns.resolves.toEqualTypeOf<RepoGlobs>()
  })
})
