import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findBaseCommit } from '../../../src/lib/test/findBaseCommit'
import { it } from 'vitest'
import { runGit } from '../../../src/lib/test/runGit'
import { runProgram } from '@bemoje/run/runProgram'
import { vi } from 'vitest'

vi.mock('../../../src/lib/test/runGit')
vi.mock('@bemoje/run/runProgram', () => {
  return { runProgram: vi.fn() }
})
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})

type Checkout = { branch?: string; refs: Record<string, string> }

/** A git with `branch` checked out (none: a detached HEAD) and the merge base of HEAD with each of the `refs`. */
function mockGit({ branch, refs }: Checkout) {
  vi.mocked(runGit).mockImplementation(async (args) => {
    if (args[0] === 'branch') {
      return branch === undefined ? [] : [branch]
    }
    expect(args.slice(0, 2)).toEqual(['merge-base', 'HEAD'])
    return [refs[args[2]]]
  })
  vi.mocked(runProgram).mockImplementation(((_program: string, args: readonly string[]) => {
    return Promise.resolve({ exitCode: args.at(-1)! in refs ? 0 : 1 })
  }) as unknown as typeof runProgram)
}

describe(findBaseCommit.name, () => {
  const BOTH = { '@{upstream}': 'last-push', 'refs/remotes/origin/dev': 'fork-point' }

  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('should compare dev and main with their own upstream', async () => {
    for (const branch of ['dev', 'main']) {
      mockGit({ branch, refs: BOTH })
      expect(await findBaseCommit()).toBe('last-push')
    }
  })

  it('should compare any other branch with origin/dev, also once it is pushed', async () => {
    for (const branch of ['w-1-some-work', 'dev-2', 'feature/main']) {
      mockGit({ branch, refs: BOTH })
      expect(await findBaseCommit()).toBe('fork-point')
    }
  })

  it('should compare a detached HEAD with origin/dev', async () => {
    mockGit({ refs: BOTH })
    expect(await findBaseCommit()).toBe('fork-point')
  })

  it('should give undefined for dev with no upstream', async () => {
    mockGit({ branch: 'dev', refs: { 'refs/remotes/origin/dev': 'fork-point' } })
    expect(await findBaseCommit()).toBeUndefined()
  })

  it('should give undefined, not the last push, for another branch with no origin/dev', async () => {
    mockGit({ branch: 'w-1-some-work', refs: { '@{upstream}': 'last-push' } })
    expect(await findBaseCommit()).toBeUndefined()
  })

  it('should let a failure of git through', async () => {
    mockGit({ branch: 'dev', refs: BOTH })
    vi.mocked(runGit).mockRejectedValue(new Error('not a git repository'))
    await expect(findBaseCommit()).rejects.toThrow('not a git repository')
  })

  it('types', () => {
    expectTypeOf(findBaseCommit).parameters.toEqualTypeOf<[]>()
    expectTypeOf(findBaseCommit).returns.resolves.toEqualTypeOf<string | undefined>()
  })
})
