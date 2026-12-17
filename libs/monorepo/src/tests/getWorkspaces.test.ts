import { Workspace } from '../Workspace'
import { afterEach } from 'vitest'
import { createTestWorkspace } from '../internal/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { getWorkspaceDirpaths } from '../getWorkspaceDirpaths'
import { getWorkspaces } from '../getWorkspaces'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../getRepoRootDirpath')
vi.mock('../getWorkspaceDirpaths')

// Not `getWorkspaces.name`: the memoized function is named `memoizedFn`
describe('getWorkspaces', () => {
  const ROOTS = ['/repo-a', '/repo-b']

  afterEach(() => {
    for (const root of ROOTS) {
      getWorkspaces.cache.delete(root)
    }
    vi.restoreAllMocks()
  })

  it('should read the workspaces once for each repo root', () => {
    const [rootA, rootB] = ROOTS
    const read = vi.spyOn(Workspace, 'read').mockImplementation((dirpath) => {
      return createTestWorkspace(dirpath, dirpath)
    })
    vi.mocked(getWorkspaceDirpaths).mockReturnValueOnce(['libs/a']).mockReturnValueOnce(['libs/b'])

    vi.mocked(getRepoRootDirpath).mockReturnValue(rootA)
    const first = getWorkspaces()
    const again = getWorkspaces()
    vi.mocked(getRepoRootDirpath).mockReturnValue(rootB)
    const other = getWorkspaces()

    expect(again).toBe(first)
    expect(
      first.map((workspace) => {
        return workspace.path
      })
    ).toEqual(['libs/a'])
    expect(
      other.map((workspace) => {
        return workspace.path
      })
    ).toEqual(['libs/b'])
    expect(getWorkspaceDirpaths).toHaveBeenCalledTimes(2)
    expect(read.mock.calls).toEqual([['libs/a'], ['libs/b']])
  })
})
