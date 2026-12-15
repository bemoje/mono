import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { RunOptions } from '../commands/run'
import { afterEach } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { loadRepoGlobs } from '../lib/repoGlobs'
import { planRun } from '@bemoje/tasks/planRun'
import { runAction } from '../commands/run'
import { runTasks } from '@bemoje/tasks/runTasks'
import { searchCheckbox } from '@bemoje/prompt/searchCheckbox'
import { vi } from 'vitest'

vi.mock('@bemoje/prompt/searchCheckbox', () => {
  return { searchCheckbox: vi.fn() }
})
vi.mock('@bemoje/tasks/planRun', () => {
  return { planRun: vi.fn() }
})
vi.mock('@bemoje/tasks/runTasks', () => {
  return { runTasks: vi.fn() }
})
vi.mock('../lib/createImportGraph', () => {
  return {
    createImportGraph: vi.fn(async () => {
      return new Map()
    }),
  }
})
vi.mock('../lib/repoGlobs', () => {
  return {
    loadRepoGlobs: vi.fn(async () => {
      return { problems: [] }
    }),
  }
})

describe(runAction.name, () => {
  const logger = { log: vi.fn(), error: vi.fn(), warn: vi.fn() } as unknown as ConsoleLike
  afterEach(() => {
    vi.restoreAllMocks()
    process.exitCode = undefined
  })
  const runOnce = async (args = ['typecheck'], argv = args, opts: RunOptions = {}) => {
    vi.mocked(runTasks).mockClear()
    vi.mocked(runTasks).mockResolvedValue({
      plan: {
        root: '',
        selection: [],
        isForced: false,
        hasImportGraph: true,
        foldersToEmpty: [],
        refusals: [],
        notes: [],
        tasks: [],
      },
      isPassed: true,
      tasks: [],
      leftRunning: [],
      reruns: [],
    } as never)
    await runAction(args, opts, { logger, argv })
    return vi.mocked(runTasks).mock.calls[0]?.[0]
  }

  it('should give the words after -- to the tool of the task, and take them for no task or glob', async () => {
    const options = await runOnce(['typecheck', '-p', 'x'], ['typecheck', '--', '-p', 'x'])
    expect(options.toolArgs).toEqual(['-p', 'x'])
    expect(
      options.tasks.map(({ name }) => {
        return name
      })
    ).toEqual(['typecheck'])
  })

  it("should have the run put the task's name in cyan before each line it prints", async () => {
    const { formatPrefix } = await runOnce()
    expect(formatPrefix!('eslint-check')).toBe(colors.cyan('[eslint-check]:'))
  })

  it('should print the lines of the tasks as the run gives them, to the stream they are for', async () => {
    const { print } = await runOnce()
    print!('[a]: out', 'stdout')
    print!('[a]: err', 'stderr')
    expect(logger.log).toHaveBeenCalledWith('[a]: out')
    expect(logger.error).toHaveBeenCalledWith('[a]: err')
  })

  it('should run the tasks named with the concurrency asked for, 4 by default, and pass when the run passed', async () => {
    const options = await runOnce()
    expect(
      options.tasks.map(({ name }) => {
        return name
      })
    ).toEqual(['typecheck'])
    expect(options.concurrency).toBe(4)
    expect(process.exitCode).toBe(0)
  })

  it('should print the warnings of the plan in yellow, before the run and with --plan, and the other lines as they are', async () => {
    const plan = {
      root: '',
      selection: [],
      isForced: false,
      isFix: false,
      toolArgs: [],
      hasImportGraph: true,
      foldersToEmpty: [],
      refusals: [],
      notes: [{ kind: 'runsBeforeWriters', task: 'a', writers: ['b'], file: 'src/a.ts' }],
      tasks: [],
    }
    const header = 'plan: 0 to run, 0 skipped'
    const warning =
      '  warning: a runs before b, which writes what it reads (src/a.ts): if a must come last, declare the order with dependsOn or after'

    vi.mocked(logger.log).mockClear()
    vi.mocked(runTasks).mockImplementationOnce(async (options) => {
      options.onPlan?.(plan as never)
      return { plan, isPassed: true, tasks: [], leftRunning: [], reruns: [] } as never
    })
    await runAction(['typecheck'], {}, { logger, argv: ['typecheck'] })
    expect(vi.mocked(logger.log).mock.calls.slice(0, 3)).toEqual([[header], [colors.yellow(warning)], ['']])

    vi.mocked(logger.log).mockClear()
    vi.mocked(planRun).mockResolvedValueOnce(plan as never)
    await runAction(['typecheck'], { plan: true }, { logger, argv: ['typecheck'] })
    expect(vi.mocked(logger.log).mock.calls).toEqual([[header], [colors.yellow(warning)]])
  })

  it('should warn of each problem of the config it read, in one line each, and run all the same', async () => {
    vi.mocked(runTasks).mockClear()
    vi.mocked(logger.warn).mockClear()
    vi.mocked(loadRepoGlobs).mockResolvedValueOnce({
      problems: [{ file: 'repo.config.ts', key: 'x', message: 'repo.config.ts: x is unknown' }],
    } as never)
    expect((await runOnce()).toolArgs).toEqual([])
    expect(vi.mocked(logger.warn).mock.calls).toEqual([['repo.config.ts: x is unknown']])
    expect(runTasks).toHaveBeenCalledTimes(1)
    expect(process.exitCode).toBe(0)
  })

  it('should tell a repo without a repo.config.ts so, as a refused command line, and run nothing', async () => {
    vi.mocked(runTasks).mockClear()
    vi.mocked(loadRepoGlobs).mockRejectedValueOnce(new Error('There is no repo.config.ts in the root of the repo'))
    await runAction(['typecheck'], {}, { logger, argv: ['typecheck'] })
    expect(logger.error).toHaveBeenCalledWith(colors.red('There is no repo.config.ts in the root of the repo'))
    expect(process.exitCode).toBe(1)
    expect(runTasks).not.toHaveBeenCalled()
  })

  it('should run the tasks picked with select, where those named are picked already, and keep the globs', async () => {
    vi.mocked(searchCheckbox).mockResolvedValueOnce(['eslint', 'typecheck'])
    const options = await runOnce(['typecheck', 'libs'], ['typecheck', 'libs'], { select: true })
    const { choices } = vi.mocked(searchCheckbox).mock.lastCall![0] as {
      choices: readonly { value: string; checked: boolean }[]
    }
    expect(
      choices
        .filter((choice) => {
          return choice.checked
        })
        .map(({ value }) => {
          return value
        })
    ).toEqual(['typecheck'])
    expect(
      options!.tasks.map(({ name }) => {
        return name
      })
    ).toEqual(['eslint', 'typecheck'])
    expect(options!.selection).toEqual(['libs'])
  })

  it('should run nothing when select picks no task, or is cancelled', async () => {
    vi.mocked(searchCheckbox).mockResolvedValueOnce([])
    expect(await runOnce(['typecheck'], ['typecheck'], { select: true })).toBeUndefined()
    const cancelled = Object.assign(new Error('User force closed the prompt'), { name: 'ExitPromptError' })
    vi.mocked(searchCheckbox).mockRejectedValueOnce(cancelled)
    expect(await runOnce(['typecheck'], ['typecheck'], { select: true })).toBeUndefined()
    expect(
      vi.mocked(logger.log).mock.calls.filter(([line]) => {
        return line === 'No task selected. Nothing run.'
      })
    ).toHaveLength(2)
  })
})
