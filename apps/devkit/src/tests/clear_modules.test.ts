import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from '@bemoje/monorepo/RUN_FUNCTION_OF_PACKAGE_MANAGER'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { clearNodeModulesAction } from '../commands/clear_modules'
import { confirmPrompt } from '@bemoje/terminal/confirmPrompt'
import { createRunContext } from './helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs'
import { glob } from 'glob'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('@bemoje/terminal/confirmPrompt', () => {
  return { confirmPrompt: vi.fn() }
})
vi.mock('glob', () => {
  return { glob: vi.fn() }
})
vi.mock('@bemoje/monorepo/getWorkspaces', () => {
  return {
    getWorkspaces: () => {
      return [{ path: 'libs/a', buildDir: 'libs/a/dist' }]
    },
  }
})
vi.mock('@bemoje/monorepo/getPackageManager', () => {
  const call = (typed: string) => {
    return { packageManager: 'yarn', args: typed.split(' ').slice(1), typed }
  }
  return {
    getPackageManager: () => {
      return {
        name: 'yarn',
        lockfile: 'yarn.lock',
        clearCache: () => {
          return call('yarn cache clean')
        },
        install: () => {
          return call('yarn install')
        },
      }
    },
  }
})
vi.mock('@bemoje/monorepo/RUN_FUNCTION_OF_PACKAGE_MANAGER', () => {
  return { RUN_FUNCTION_OF_PACKAGE_MANAGER: { yarn: vi.fn() } }
})

describe(clearNodeModulesAction.name, () => {
  const isTTYBefore = Object.getOwnPropertyDescriptor(process.stdin, 'isTTY')
  const logger = { info: vi.fn() }
  const run = vi.mocked(RUN_FUNCTION_OF_PACKAGE_MANAGER.yarn)
  const actionWith = (opts: { dryRun?: boolean; yes?: boolean }) => {
    return clearNodeModulesAction(createRunContext({ opts, logger }) as never)
  }

  beforeEach(() => {
    Object.defineProperty(process.stdin, 'isTTY', { value: true, configurable: true })
    vi.mocked(glob).mockResolvedValue(['node_modules', 'libs/a/node_modules'] as never)
    vi.spyOn(fs, 'rmSync').mockImplementation(() => {})
    run.mockResolvedValue({ failed: false } as never)
  })

  afterEach(() => {
    if (isTTYBefore) {
      Object.defineProperty(process.stdin, 'isTTY', isTTYBefore)
    } else {
      Reflect.deleteProperty(process.stdin, 'isTTY')
    }
    vi.restoreAllMocks()
    vi.clearAllMocks()
  })

  it('should only list what it would remove with dryRun, and ask nothing', async () => {
    await actionWith({ dryRun: true })
    expect(logger.info).toHaveBeenCalledWith('', 0, 'libs/a/node_modules')
    expect(confirmPrompt).not.toHaveBeenCalled()
    expect(fs.rmSync).not.toHaveBeenCalled()
    expect(run).not.toHaveBeenCalled()
  })

  it('should remove nothing, and not install, when the owner does not confirm', async () => {
    vi.mocked(confirmPrompt).mockResolvedValue(false)
    await actionWith({})
    expect(confirmPrompt).toHaveBeenCalledTimes(1)
    expect(fs.rmSync).not.toHaveBeenCalled()
    expect(run).not.toHaveBeenCalled()
  })

  it('should remove each listed path, clear the cache and install, when the owner confirms', async () => {
    vi.mocked(confirmPrompt).mockResolvedValue(true)
    await actionWith({})
    expect(fs.rmSync).toHaveBeenCalledTimes(2)
    expect(fs.rmSync).toHaveBeenCalledWith('libs/a/node_modules', { recursive: true, force: true })
    expect(
      run.mock.calls.map(([args]) => {
        return args
      })
    ).toEqual([['cache', 'clean'], ['install']])
  })

  it('should fail with a message that says to pass -y, and remove nothing, when stdin is not a terminal', async () => {
    Object.defineProperty(process.stdin, 'isTTY', { value: undefined, configurable: true })
    await expect(actionWith({})).rejects.toThrow('pass -y')
    expect(confirmPrompt).not.toHaveBeenCalled()
    expect(fs.rmSync).not.toHaveBeenCalled()
    expect(run).not.toHaveBeenCalled()
  })

  it('should not ask with yes', async () => {
    await actionWith({ yes: true })
    expect(confirmPrompt).not.toHaveBeenCalled()
    expect(fs.rmSync).toHaveBeenCalledTimes(2)
  })

  it('should throw the command that failed, and how it ended', async () => {
    run.mockResolvedValue({ failed: true, exitCode: 1 } as never)
    await expect(actionWith({ yes: true })).rejects.toThrow('yarn cache clean failed with exit code 1')
  })
})
