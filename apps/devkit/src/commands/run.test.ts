import type { Logger } from '@bemoje/node/Logger'
import { afterEach } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { loadRepoGlobs } from '../lib/repoGlobs'
import { runAction } from './run'
import { runTasks } from '@bemoje/tasks/runTasks'
import { vi } from 'vitest'

vi.mock('@bemoje/tasks/runTasks', () => {
  return { runTasks: vi.fn() }
})
vi.mock('../lib/createImportGraph', () => {
  return { createImportGraph: vi.fn(async () => new Map()) }
})
vi.mock('../lib/repoGlobs', () => {
  return {
    loadRepoGlobs: vi.fn(async () => {
      return { problems: [] }
    }),
  }
})

describe(runAction.name, () => {
  const logger = { log: vi.fn(), error: vi.fn(), warn: vi.fn() } as unknown as Logger
  afterEach(() => {
    vi.restoreAllMocks()
    process.exitCode = undefined
  })
  const runOnce = async (args = ['typecheck'], argv = args) => {
    vi.mocked(runTasks).mockClear()
    vi.spyOn(console, 'log').mockImplementation(() => {})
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
      notes: [],
    } as never)
    await runAction(args, {}, { logger, argv })
    return vi.mocked(runTasks).mock.calls[0][0]
  }

  it('should give the words after -- to the tool of the task, and take them for no task or glob', async () => {
    const options = await runOnce(['typecheck', '-p', 'x'], ['typecheck', '--', '-p', 'x'])
    expect(options.toolArgs).toEqual(['-p', 'x'])
    expect(options.tasks.map(({ name }) => name)).toEqual(['typecheck'])
  })

  it("should have the run put the task's name in cyan before each line it prints", async () => {
    const { formatPrefix } = await runOnce()
    expect(formatPrefix!('eslint-check')).toBe(colors.cyan('[eslint-check]:'))
  })

  it('should print the lines of the tasks as the run gives them, to the stream they are for', async () => {
    const { print } = await runOnce()
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    print!('[a]: out', 'stdout')
    print!('[a]: err', 'stderr')
    expect(console.log).toHaveBeenCalledWith('[a]: out')
    expect(error).toHaveBeenCalledWith('[a]: err')
  })

  it('should run the tasks named with the concurrency asked for, 4 by default, and pass when the run passed', async () => {
    const options = await runOnce()
    expect(options.tasks.map(({ name }) => name)).toEqual(['typecheck'])
    expect(options.concurrency).toBe(4)
    expect(process.exitCode).toBe(0)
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
})
