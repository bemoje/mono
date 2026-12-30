import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { formatRepo } from '../../../src/lib/tools/formatRepo'
import { getRepoRootDirpath } from '../../../src/repo/workspaces/getRepoRootDirpath'
import { getRepoTags } from '../../../src/repo/config/getRepoTags'
import { globsOf } from '@bemoje/tags/globsOf'
import { it } from 'vitest'
import repo from '../../../../../repo.config.ts'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runNpmBin')
vi.mock('../../../src/repo/config/readTestReads', () => {
  return {
    readTestReads: async () => {
      return { testReads: {}, problems: [] }
    },
  }
})

describe(formatRepo.name, () => {
  it('should hand prettier the globs of tools.prettier.files and the cache directory of repo.config.ts', async () => {
    const globs = globsOf(getRepoTags().tags, ...repo.tools.prettier.files)
    assert(globs.ok)
    const files = [
      ...globs.include,
      ...globs.exclude.map((glob) => {
        return `!${glob}`
      }),
    ]

    await formatRepo()

    expect(runNpmBin).toHaveBeenCalledExactlyOnceWith(
      'prettier',
      expect.arrayContaining(['--cache-location', `${repo.root.caches.prettier}/.prettier-cache`]),
      expect.objectContaining({ cwd: getRepoRootDirpath() })
    )
    const [, args] = vi.mocked(runNpmBin).mock.calls[0]
    expect(args?.slice(-files.length)).toEqual(files)
    expect(args).not.toContain('.')
  })
})
