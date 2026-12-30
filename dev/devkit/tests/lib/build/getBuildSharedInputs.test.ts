import { Workspace } from '../../../src/repo/workspaces/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getBuildSharedInputs } from '../../../src/lib/build/getBuildSharedInputs'
import { getLocalImportClosure } from '../../../src/repo/graph/getLocalImportClosure'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return {
    default: {
      existsSync: () => {
        return true
      },
    },
  }
})
vi.mock('typescript', () => {
  const extendsOf = (path: string) => {
    if (path.endsWith('libs/a/tsconfig.json')) {
      return '../../tsconfig.json'
    }
    return path.endsWith('repo/tsconfig.json') ? './tsconfig.paths.json' : undefined
  }
  return {
    default: {
      readConfigFile: (path: string) => {
        return { config: { extends: extendsOf(path) } }
      },
      sys: {},
    },
  }
})
vi.mock('../../../src/repo/graph/getLocalImportClosure')
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../../../src/repo/workspaces/getWorkspaces')

describe(getBuildSharedInputs.name, () => {
  it('should include the build commands, the root tsconfigs, what the tsup configs import, package.json and the lockfile', () => {
    vi.mocked(getWorkspaces).mockReturnValue([
      new Workspace({ path: 'libs/a', root: '/repo', packageJson: { name: '@fix/a' } }),
    ])
    vi.mocked(getLocalImportClosure).mockImplementation((files) => {
      return files.some((file) => {
        return file.includes('buildLib')
      })
        ? ['dev/devkit/src/lib/build/buildLib.ts', 'dev/devkit/src/lib/build/skipUnneededBuild.ts']
        : ['libs/a/tsup.config.ts', 'dev/devkit/src/repo/exports/createLibEntryPlugin.ts', 'tsup.config.ts']
    })
    expect(getBuildSharedInputs()).toEqual([
      'dev/devkit/src/lib/build/buildLib.ts',
      'dev/devkit/src/lib/build/skipUnneededBuild.ts',
      'dev/devkit/src/repo/exports/createLibEntryPlugin.ts',
      'tsconfig.json',
      'tsconfig.paths.json',
      'tsup.config.ts',
      'package.json',
      'yarn.lock',
      '.yarnrc.yml',
    ])
  })

  it('should be typed as paths', () => {
    expectTypeOf(getBuildSharedInputs).toEqualTypeOf<() => string[]>()
  })
})
