import { beforeEach } from 'vitest'
import { clearNodeModulesAction } from '../../src/commands/clear-node-modules'
import { createRunContext } from '../helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs'
import fsExtra from 'fs-extra'
import { it } from 'vitest'
import { listCleanInstallPaths } from '../../src/lib/dependencies/listCleanInstallPaths'
import { runProgramCallOnTerminal } from '../../src/repo/run/runProgramCallOnTerminal'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('fs', () => {
  return { default: { rmSync: vi.fn() } }
})
vi.mock('fs-extra', () => {
  return { default: { lstatSync: vi.fn() } }
})
vi.mock('../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../../src/repo/packages/getPackageManager', () => {
  return {
    getPackageManager: () => {
      return { name: 'yarn', clearCache: vi.fn(), install: vi.fn() }
    },
  }
})
vi.mock('../../src/lib/dependencies/listCleanInstallPaths')
vi.mock('../../src/repo/run/runProgramCallOnTerminal')

const clear = async () => {
  const ctx = createRunContext<Parameters<typeof clearNodeModulesAction>[0]>({
    args: [],
    opts: { yes: true },
    logger: { info: vi.fn() },
  })
  await clearNodeModulesAction(ctx)
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(listCleanInstallPaths).mockResolvedValue(['.cache', 'node_modules'])
  vi.mocked(runProgramCallOnTerminal).mockResolvedValue({ failed: false } as never)
})

describe(clearNodeModulesAction.name, () => {
  it('should remove each listed path of the repo', async () => {
    await clear()
    expect(
      vi.mocked(fs.rmSync).mock.calls.map(([path]) => {
        return path
      })
    ).toEqual([upath.resolve('/repo/.cache'), upath.resolve('/repo/node_modules')])
  })

  it('should remove nothing when one of them is a link', async () => {
    vi.mocked(fsExtra.lstatSync).mockImplementation(((path: string) => {
      return {
        isSymbolicLink: () => {
          return path === '/repo/node_modules'
        },
      }
    }) as never)
    await expect(clear()).rejects.toThrow('/repo/node_modules is a link')
    expect(fs.rmSync).not.toHaveBeenCalled()
  })
})
