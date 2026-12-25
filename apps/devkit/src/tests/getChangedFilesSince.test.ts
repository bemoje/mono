import { describe } from 'vitest'
import { expect } from 'vitest'
import { getChangedFilesSince } from '../lib/test/getChangedFilesSince'
import { it } from 'vitest'
import { runGit } from '../lib/test/runGit'
import { vi } from 'vitest'

vi.mock('../lib/test/runGit')
vi.mock('../repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})

describe(getChangedFilesSince.name, () => {
  it('should give the diff and the untracked files, normalized, without duplicates, sorted', async () => {
    vi.mocked(runGit).mockImplementation(async ([command]) => {
      return command === 'diff' ? ['libs/b/src/b.ts', 'libs\\a\\src\\a.ts'] : ['libs/a/src/a.ts', 'apps/c/new.ts']
    })
    expect(await getChangedFilesSince('base')).toEqual(['apps/c/new.ts', 'libs/a/src/a.ts', 'libs/b/src/b.ts'])
  })
})
