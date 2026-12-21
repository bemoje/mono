import { Workspace } from '../Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getBuildSharedInputs } from '../getBuildSharedInputs'
import { getLocalImportClosure } from '../getLocalImportClosure'
import { getWorkspaces } from '../getWorkspaces'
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
vi.mock('../getLocalImportClosure')
vi.mock('../getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../getWorkspaces')

describe(getBuildSharedInputs.name, () => {
  it('should include the build commands, the root tsconfigs, what the tsup configs import, package.json and the lockfile', () => {
    vi.mocked(getWorkspaces).mockReturnValue([
      new Workspace({ path: 'libs/a', root: '/repo', packageJson: { name: '@fix/a' } }),
    ])
    vi.mocked(getLocalImportClosure).mockImplementation((files) => {
      return files.some((file) => {
        return file.includes('buildLib')
      })
        ? ['apps/devkit/src/lib/buildLib.ts', 'apps/devkit/src/lib/skipUnneededBuild.ts']
        : ['libs/a/tsup.config.ts', 'libs/monorepo/src/createSideEffectEntryPlugin.ts', 'tsup.config.ts']
    })
    expect(getBuildSharedInputs()).toEqual([
      'apps/devkit/src/lib/buildLib.ts',
      'apps/devkit/src/lib/skipUnneededBuild.ts',
      'libs/monorepo/src/createSideEffectEntryPlugin.ts',
      'tsconfig.json',
      'tsconfig.paths.json',
      'tsup.config.ts',
      'package.json',
      'yarn.lock',
      '.yarnrc.yml',
    ])
  })
})
