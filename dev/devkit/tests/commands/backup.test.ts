import type { DevkitCommands } from '../../src/lib/DevkitCommands'
import { ExecaError } from '@bemoje/run/ExecaError'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { afterEach } from 'vitest'
import { backupAction } from '../../src/commands/backup'
import { createRunContext } from '../helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { runGit } from '../../src/lib/test/runGit'
import { runTsFile } from '../../src/lib/work-app/runTsFile'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), lstatSync: vi.fn(), realpathSync: { native: vi.fn() } } }
})
vi.mock('../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../../src/lib/test/runGit', () => {
  return { runGit: vi.fn() }
})
vi.mock('../../src/lib/work-app/runTsFile', () => {
  return { runTsFile: vi.fn() }
})

const PLAYGROUND = '/repo/dev/playground/src'
const WORK = '/repo/.work'

describe(backupAction.name, () => {
  const logger = { log: vi.fn(), warn: vi.fn() }
  let steps: string[] = []
  const backUp = () => {
    return backupAction(createRunContext<RunContextOf<DevkitCommands['backup']>>({ args: [], opts: {}, logger }))
  }
  const failureOf = (stderr: string[]) => {
    return Object.assign(Object.create(ExecaError.prototype) as ExecaError, { stderr })
  }
  const givenRepos = ({ staged = [] as string[], pushError = undefined as Error | undefined } = {}) => {
    vi.mocked(fs.existsSync).mockReturnValue(true)
    vi.mocked(runTsFile).mockImplementation((async () => {
      steps.push(`${WORK} snapshot`)
    }) as never)
    vi.mocked(runGit).mockImplementation(async (args, options) => {
      steps.push(`${options?.cwd} ${args.slice(2).join(' ')}`)
      if (args.includes('push') && options?.cwd === PLAYGROUND && pushError) {
        throw pushError
      }
      return args.includes('diff') ? staged : []
    })
  }
  const stepsIn = (cwd: string) => {
    return steps
      .filter((step) => {
        return step.startsWith(`${cwd} `)
      })
      .map((step) => {
        return step.slice(cwd.length + 1)
      })
  }

  afterEach(() => {
    steps = []
    vi.resetAllMocks()
  })

  it('should do nothing where there is no nested repo', async () => {
    vi.mocked(fs.existsSync).mockReturnValue(false)
    await backUp()
    expect(runGit).not.toHaveBeenCalled()
    expect(runTsFile).not.toHaveBeenCalled()
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it('should name the nested repo in every git call, and never ask for a password', async () => {
    givenRepos({ staged: ['a.ts'] })
    await backUp()
    for (const [args, options] of vi.mocked(runGit).mock.calls) {
      expect(args.slice(0, 2)).toEqual(['--git-dir=.git', '--work-tree=.'])
      expect([PLAYGROUND, WORK]).toContain(options?.cwd)
      expect(options?.env).toMatchObject({ GIT_TERMINAL_PROMPT: '0' })
    }
  })

  it('should not commit a clean tree, and push what was not pushed', async () => {
    givenRepos()
    await backUp()
    expect(stepsIn(PLAYGROUND)).toEqual(['add --all', 'diff --cached --name-only', 'push'])
    expect(logger.log).not.toHaveBeenCalled()
  })

  it('should commit each dirty tree with its message, the copy of the database made first', async () => {
    givenRepos({ staged: ['a.ts'] })
    await backUp()
    const committed = (message: string) => {
      return ['add --all', 'diff --cached --name-only', `commit --message=${message}`, 'push']
    }
    expect(stepsIn(PLAYGROUND)).toEqual(committed('play'))
    expect(stepsIn(WORK)).toEqual(['snapshot', ...committed('work')])
    expect(runTsFile).toHaveBeenCalledExactlyOnceWith('dev/work/src/main.ts', ['backup-database'])
  })

  it('should not add .work when the copy of the database fails, and back up the playground', async () => {
    givenRepos()
    vi.mocked(runTsFile).mockRejectedValue(failureOf(['error: database is locked']))
    await expect(backUp()).resolves.toBeUndefined()
    expect(stepsIn(WORK)).toEqual([])
    expect(stepsIn(PLAYGROUND)).toContain('push')
    expect(logger.warn).toHaveBeenCalledExactlyOnceWith('Could not back up .work: error: database is locked')
  })

  it('should not touch a nested repo that a link out of the repo leads to, and back up the other', async () => {
    givenRepos()
    vi.mocked(fs.lstatSync).mockImplementation(((path: string) => {
      return {
        isSymbolicLink: () => {
          return path === WORK
        },
      }
    }) as never)
    vi.mocked(fs.realpathSync.native).mockImplementation(((path: string) => {
      return path === WORK ? '/elsewhere' : path
    }) as never)
    await backUp()
    expect(stepsIn(WORK)).toEqual([])
    expect(stepsIn(PLAYGROUND)).toContain('push')
    expect(logger.warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(`${WORK} is a link`))
  })

  it('should warn with what git says when a push fails, and back up the other', async () => {
    const stderr = ['To https://example.com/playground.git', ' ! [rejected] main -> main (fetch first)']
    givenRepos({ pushError: failureOf(stderr) })
    await expect(backUp()).resolves.toBeUndefined()
    expect(stepsIn(WORK)).toContain('push')
    expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
      'Could not back up the playground: ! [rejected] main -> main (fetch first)'
    )
  })
})
