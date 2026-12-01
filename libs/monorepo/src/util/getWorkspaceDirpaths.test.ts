import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { globSync } from 'glob'
import { it } from 'vitest'
import path from 'upath'
import { vi } from 'vitest'

vi.mock('upath', () => ({
  default: {
    joinSafe: vi.fn((...args: string[]) => args.join('/')),
    normalizeSafe: vi.fn((p: string) => p),
  },
}))
vi.mock('fs-extra', () => ({ default: { existsSync: vi.fn(), readJsonSync: vi.fn() } }))
vi.mock('glob', () => ({ globSync: vi.fn() }))
const mockFs = vi.mocked(fs)
const mockPath = vi.mocked(path)
const mockGlobSync = vi.mocked(globSync)

describe('getWorkspaceDirpaths', () => {
  it('should return workspace directory paths from glob patterns', async () => {
    // Mock getRepoRootDirpath (called internally)
    mockFs.existsSync.mockReturnValue(true)
    mockFs.readJsonSync
      .mockReturnValueOnce({ workspaces: ['libs/*', 'apps/*'] }) // getRepoRootDirpath reads root pkg
      .mockReturnValueOnce({ workspaces: ['libs/*', 'apps/*'] }) // getWorkspaceDirpaths reads root pkg

    mockGlobSync.mockReturnValueOnce(['libs/array'] as any).mockReturnValueOnce(['apps/devkit'] as any)

    const { getWorkspaceDirpaths } = await import('./getWorkspaceDirpaths')
    const result = getWorkspaceDirpaths()

    expect(result).toEqual(['libs/array', 'apps/devkit'])
  })

  it('should throw when no workspaces found in package.json', async () => {
    vi.resetModules()

    mockFs.existsSync.mockReturnValue(true)
    mockFs.readJsonSync
      .mockReturnValueOnce({ workspaces: ['libs/*'] }) // getRepoRootDirpath reads root pkg
      .mockReturnValueOnce({ name: 'mono' }) // getWorkspaceDirpaths reads root pkg - no workspaces

    const { getWorkspaceDirpaths } = await import('./getWorkspaceDirpaths')

    expect(() => getWorkspaceDirpaths()).toThrow('No workspaces found in package.json')
  })

  it('should match the patterns from the repo root, also in the object form of workspaces', async () => {
    vi.resetModules()
    mockGlobSync.mockReset()

    mockFs.existsSync.mockReturnValue(true)
    mockFs.readJsonSync.mockReset().mockReturnValue({ workspaces: { packages: ['packages/*', '.'] } })
    mockGlobSync.mockReturnValueOnce(['packages/x'] as any)

    const { getWorkspaceDirpaths } = await import('./getWorkspaceDirpaths')

    expect(getWorkspaceDirpaths()).toEqual(['packages/x'])
    expect(mockGlobSync).toHaveBeenCalledTimes(1)
    expect(mockGlobSync).toHaveBeenCalledWith('packages/*', { cwd: process.cwd() })
  })
})
