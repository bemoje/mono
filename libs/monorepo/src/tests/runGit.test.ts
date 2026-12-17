import { ExecaError } from '@bemoje/run/ExecaError'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createGitRepo } from '../internal/createGitRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { it } from 'vitest'
import { runGit } from '../runGit'
import { vi } from 'vitest'

vi.mock('../getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn() }
})

describe(runGit.name, () => {
  let repo: ReturnType<typeof createGitRepo>

  beforeAll(() => {
    repo = createGitRepo({ 'a.ts': '', 'dir with space/ünï cøde.ts': '' })
    repo.commitAll('first')
    repo.commitAll('')
  })
  afterAll(() => {
    return repo.cleanup()
  })

  it('should give the lines of stdout without the empty ones', async () => {
    expect(await runGit(['log', '--format=%s'], { cwd: repo.root })).toEqual(['first'])
    expect(await runGit(['ls-files'], { cwd: repo.root })).toHaveLength(2)
  })

  it('should not quote a path with a non-ASCII letter', async () => {
    expect(await runGit(['ls-files'], { cwd: repo.root })).toContain('dir with space/ünï cøde.ts')
  })

  it('should run in the given cwd, by default the repo root', async () => {
    expect(await runGit(['rev-parse', '--show-toplevel'], { cwd: repo.root })).toEqual([repo.root])
    vi.mocked(getRepoRootDirpath).mockReturnValue(repo.root)
    expect(await runGit(['rev-parse', '--show-toplevel'])).toEqual([repo.root])
  })

  it('should reject when git exits with a code other than 0', async () => {
    const failure = runGit(['rev-parse', '--verify', 'no-such-commit'], { cwd: repo.root })
    await expect(failure).rejects.toBeInstanceOf(ExecaError)
    await expect(failure).rejects.toMatchObject({ exitCode: 128 })
  })
})
