import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getEmptyWorkspaceFiles } from '../../../src/lib/cleanup/getEmptyWorkspaceFiles'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../../../src/repo/workspaces/getWorkspaces', () => {
  return {
    getWorkspaces: () => {
      return [createTestWorkspace('@x/playground', 'dev/playground')]
    },
  }
})
vi.mock('glob', () => {
  return {
    globSync: () => {
      return ['empty.ts', 'src/empty.ts', 'src/.git/FETCH_HEAD', 'linked/empty.ts'].map((file) => {
        return {
          size: 0,
          isFile: () => {
            return true
          },
          fullpath: () => {
            return `/repo/dev/playground/${file}`
          },
        }
      })
    },
  }
})
vi.mock('fs-extra', () => {
  return {
    default: {
      existsSync: (path: string) => {
        return path === '/repo/dev/playground/src/.git'
      },
      lstatSync: (path: string) => {
        return {
          isSymbolicLink: () => {
            return path === '/repo/dev/playground/linked'
          },
        }
      },
    },
  }
})

describe(getEmptyWorkspaceFiles.name, () => {
  it('should leave out the files of a directory that is a git repo of its own, and those behind a link', () => {
    expect(getEmptyWorkspaceFiles()).toEqual(['dev/playground/empty.ts'])
  })
})
