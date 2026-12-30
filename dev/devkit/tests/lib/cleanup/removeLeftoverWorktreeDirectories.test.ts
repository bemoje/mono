import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { removeLeftoverWorktreeDirectories } from '../../../src/lib/cleanup/removeLeftoverWorktreeDirectories'
import repo from '../../../../../repo.config.ts'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { readdir: vi.fn(), remove: vi.fn(), stat: vi.fn() } }
})
vi.mock('@bemoje/run/runProgramSync', () => {
  return {
    runProgramSync: (_program: string, args: string[]) => {
      return { stdout: args[0] === 'rev-parse' ? '/repo/.git' : '' }
    },
  }
})
vi.mock('../../../src/repo/files/resolveRemovable', () => {
  return {
    resolveRemovable: (_dirpath: string, path: string) => {
      return path
    },
  }
})

const WORKTREES = upath.join('/repo', repo.root.worktrees)

function errorOf(code: string): Error {
  return Object.assign(new Error(code), { code })
}

describe(removeLeftoverWorktreeDirectories.name, () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(fs.readdir).mockImplementation((async (dirpath: string) => {
      return dirpath === WORKTREES ? ['gone', 'left'] : []
    }) as never)
    vi.mocked(fs.stat).mockResolvedValue({
      isDirectory: () => {
        return true
      },
    } as never)
  })

  it('should skip a directory gone since it was listed, and go on', async () => {
    vi.mocked(fs.stat).mockRejectedValueOnce(errorOf('ENOENT') as never)
    const onRemoval = vi.fn()
    await removeLeftoverWorktreeDirectories(onRemoval)
    expect(onRemoval.mock.calls).toEqual([[{ path: `${WORKTREES}/left` }]])
  })

  it('should throw what is not a directory being gone', async () => {
    vi.mocked(fs.stat).mockRejectedValueOnce(errorOf('EPERM') as never)
    await expect(removeLeftoverWorktreeDirectories(vi.fn())).rejects.toThrow('EPERM')
    vi.mocked(fs.readdir).mockRejectedValueOnce(errorOf('EACCES') as never)
    await expect(removeLeftoverWorktreeDirectories(vi.fn())).rejects.toThrow('EACCES')
  })
})
