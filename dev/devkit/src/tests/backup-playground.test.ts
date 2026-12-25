import type { DevkitCommands } from '../lib/DevkitCommands'
import { ExecaError } from '@bemoje/run/ExecaError'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { afterEach } from 'vitest'
import { backupPlaygroundAction } from '../commands/backup-playground'
import { createRunContext } from './helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { runGit } from '../lib/test/runGit'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn() } }
})
vi.mock('../repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../lib/test/runGit', () => {
  return { runGit: vi.fn() }
})

describe(backupPlaygroundAction.name, () => {
  const logger = { log: vi.fn(), warn: vi.fn() }
  const backUp = () => {
    return backupPlaygroundAction(
      createRunContext<RunContextOf<DevkitCommands['backup-playground']>>({ args: [], opts: {}, logger })
    )
  }
  const givenRepo = ({ staged = [] as string[], pushError = undefined as Error | undefined } = {}) => {
    vi.mocked(fs.existsSync).mockReturnValue(true)
    vi.mocked(runGit).mockImplementation(async (args) => {
      if (args.includes('push') && pushError) {
        throw pushError
      }
      return args.includes('diff') ? staged : []
    })
  }
  const commands = () => {
    return vi.mocked(runGit).mock.calls.map(([args]) => {
      return args.slice(2).join(' ')
    })
  }

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should do nothing where the playground has no repo of its own', async () => {
    vi.mocked(fs.existsSync).mockReturnValue(false)
    await backUp()
    expect(runGit).not.toHaveBeenCalled()
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it('should name the nested repo in every git call, and never ask for a password', async () => {
    givenRepo({ staged: ['a.ts'] })
    await backUp()
    for (const [args, options] of vi.mocked(runGit).mock.calls) {
      expect(args.slice(0, 2)).toEqual(['--git-dir=.git', '--work-tree=.'])
      expect(options?.cwd).toBe('/repo/dev/playground/src')
      expect(options?.env).toMatchObject({ GIT_TERMINAL_PROMPT: '0' })
    }
  })

  it('should not commit a clean tree, and push what was not pushed', async () => {
    givenRepo()
    await backUp()
    expect(commands()).toEqual(['add --all', 'diff --cached --name-only', 'push'])
    expect(logger.log).not.toHaveBeenCalled()
  })

  it('should commit a dirty tree as play, and push it', async () => {
    givenRepo({ staged: ['a.ts'] })
    await backUp()
    expect(commands()).toEqual(['add --all', 'diff --cached --name-only', 'commit --message=play', 'push'])
    expect(logger.log).toHaveBeenCalledOnce()
  })

  it('should warn with what git says, and not throw, when the push fails', async () => {
    const stderr = ['To https://example.com/playground.git', ' ! [rejected] main -> main (fetch first)']
    givenRepo({ pushError: Object.assign(Object.create(ExecaError.prototype) as ExecaError, { stderr }) })
    await expect(backUp()).resolves.toBeUndefined()
    expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
      'The playground was not backed up: ! [rejected] main -> main (fetch first)'
    )
  })
})
