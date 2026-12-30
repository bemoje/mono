import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { vi } from 'vitest'
import { checkWorkspaceFiles } from '../../../src/repo/workspaces/checkWorkspaceFiles'

vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), lstatSync: vi.fn() } }
})
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../../../src/repo/workspaces/getWorkspaceDirpaths', () => {
  return {
    getWorkspaceDirpaths: () => {
      return ['apps/x', 'libs/a']
    },
  }
})

let link: string | undefined

beforeEach(() => {
  link = undefined
  vi.mocked(fs.lstatSync).mockImplementation(((path: string) => {
    return {
      isSymbolicLink: () => {
        return path === link
      },
    }
  }) as never)
})

describe(checkWorkspaceFiles.name, () => {
  it.each(['/repo/package.json', '/repo/libs', '/repo/libs/a', '/repo/libs/a/CHANGELOG.md'])(
    'should refuse %s when it is a link to nothing',
    (path) => {
      link = path
      expect(() => {
        return checkWorkspaceFiles(['package.json', 'CHANGELOG.md'])
      }).toThrow(`${path} is a link`)
    }
  )

  it('should take any other link', () => {
    link = '/repo/libs/a/README.md'
    expect(() => {
      return checkWorkspaceFiles(['package.json'])
    }).not.toThrow()
  })

  it('should take the names of files', () => {
    expectTypeOf(checkWorkspaceFiles).toEqualTypeOf<(files: readonly string[]) => void>()
  })
})
