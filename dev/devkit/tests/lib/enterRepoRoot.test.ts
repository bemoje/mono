import { RepoRootNotFoundError } from '../../src/repo/workspaces/RepoRootNotFoundError'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { enterRepoRoot } from '../../src/lib/enterRepoRoot'
import { expect } from 'vitest'
import fs from 'node:fs'
import { getRepoRootDirpath } from '../../src/repo/workspaces/getRepoRootDirpath'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../src/repo/workspaces/getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn() }
})

describe(enterRepoRoot.name, () => {
  const chdir = vi.fn()

  beforeEach(() => {
    vi.stubEnv('INIT_CWD', undefined)
    vi.spyOn(process, 'cwd').mockReturnValue('/repo/libs/a')
    vi.spyOn(process, 'chdir').mockImplementation(chdir)
    vi.spyOn(fs.realpathSync, 'native').mockReturnValue('C:\\Repo')
    vi.mocked(getRepoRootDirpath).mockReturnValue('c:/repo')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
    vi.resetAllMocks()
  })

  it('should enter the root of the repo as it is written on disk, and return it', () => {
    expect(enterRepoRoot()).toBe('C:/Repo')
    expect(fs.realpathSync.native).toHaveBeenCalledWith('c:/repo')
    expect(chdir).toHaveBeenCalledExactlyOnceWith('C:/Repo')
  })

  it('should keep in INIT_CWD where it was started, unless that is set', () => {
    enterRepoRoot()
    expect(process.env.INIT_CWD).toBe('/repo/libs/a')

    vi.stubEnv('INIT_CWD', '/repo/apps')
    enterRepoRoot()
    expect(process.env.INIT_CWD).toBe('/repo/apps')
  })

  it('should change nothing and return undefined outside a repo', () => {
    vi.mocked(getRepoRootDirpath).mockImplementation(() => {
      throw new RepoRootNotFoundError('no repo')
    })
    expect(enterRepoRoot()).toBeUndefined()
    expect(chdir).not.toHaveBeenCalled()
    expect(process.env.INIT_CWD).toBeUndefined()
  })

  it('should throw what is no missing repo', () => {
    vi.mocked(getRepoRootDirpath).mockImplementation(() => {
      throw new Error('no access')
    })
    expect(() => {
      return enterRepoRoot()
    }).toThrow('no access')
    expect(chdir).not.toHaveBeenCalled()
  })
})
