import type { Task } from '@bemoje/tasks/Task'
import type { TaskContext } from '@bemoje/tasks/TaskContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { knip } from '../tasks/knip'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import upath from 'upath'
import { useTempRootWithCaches } from './helpers/useTempRootWithCaches'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runNpmBin', () => {
  return {
    runNpmBin: vi.fn(async () => {
      return { failed: false }
    }),
  }
})

const lines: string[] = []
const nameOf = (task: Task) => {
  return task.name
}

const context = (toolArgs: string[] = [], more: Partial<TaskContext> = {}) => {
  lines.length = 0
  vi.mocked(runNpmBin).mockClear()
  const log = {
    log: (line: string) => {
      return lines.push(line)
    },
    line: vi.fn(),
  }
  return {
    root: '/repo',
    isForced: false,
    toolArgs,
    stopSignal: new AbortController().signal,
    log,
    ...more,
  } as unknown as TaskContext
}

describe(knip.name, () => {
  it('should start knip itself on the whole repo, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context()
    await knip.run!(ctx)
    expect(runNpmBin).toHaveBeenCalledExactlyOnceWith(
      'knip',
      ['--config', 'knip.config.ts', '--cache', '--cache-location', '.cache/knip'],
      { cwd: '/repo', cancelSignal: ctx.stopSignal, reject: false, onLine: ctx.log.line }
    )
    expect(lines).toEqual(['knip --config knip.config.ts --cache --cache-location .cache/knip'])
  })

  it('should take arguments for knip, after its own, and show them', async () => {
    expect(knip.takesToolArgs).toBe(true)
    await knip.run!(context(['--include', 'files']))
    expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual([
      '--config',
      'knip.config.ts',
      '--cache',
      '--cache-location',
      '.cache/knip',
      '--include',
      'files',
    ])
    expect(lines).toEqual(['knip --config knip.config.ts --cache --cache-location .cache/knip --include files'])
  })

  it('should declare no input or config files, so that the record skips it never and its cache decides', () => {
    expect(knip.inputFiles).toBeUndefined()
    expect(knip.configFiles).toBeUndefined()
  })

  it('should start after every fixer of the run, with fix or without, and depend on missing-dependencies', () => {
    expect(knip.after.map(nameOf)).toEqual(['readme', 'eslint', 'prettier'])
    expect(knip.dependsOn.map(nameOf)).toEqual(['missing-dependencies'])
  })

  it('should fail as knip does', async () => {
    vi.mocked(runNpmBin).mockResolvedValueOnce({ failed: true, exitCode: 1 } as never)
    await expect(knip.run!(context())).rejects.toThrow('knip failed with exit code 1')
  })

  describe('the cache', () => {
    const temp = useTempRootWithCaches()

    it('should delete .cache/knip before knip starts when the run is forced, and with it only', async () => {
      let leftWhenStarted: string[] = []
      vi.mocked(runNpmBin).mockImplementationOnce(() => {
        leftWhenStarted = temp.cachesLeft()
        return { failed: false } as never
      })
      await knip.run!(context([], { root: temp.path, isForced: true }))
      expect(leftWhenStarted).toEqual(['eslint', 'prettier', 'tsc', 'tasks', 'vitest'])
      expect(temp.cachesLeft()).toEqual(['eslint', 'prettier', 'tsc', 'tasks', 'vitest'])
      expect(lines[0]).toBe('Forced: deleting the cache .cache/knip')
      expect(runNpmBin).toHaveBeenCalledOnce()
    })

    it('should run with the same arguments forced as not forced', async () => {
      await knip.run!(context(['--include', 'files'], { root: temp.path }))
      const unforced = vi.mocked(runNpmBin).mock.calls[0][1]
      await knip.run!(context(['--include', 'files'], { root: temp.path, isForced: true }))
      expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual(unforced)
    })

    it('should not delete the cache when the run is not forced', async () => {
      await knip.run!(context([], { root: temp.path }))
      expect(temp.cachesLeft()).toEqual(['eslint', 'prettier', 'knip', 'tsc', 'tasks', 'vitest'])
    })

    it('should find no cache to delete in a forced run of a root that has none', async () => {
      await expect(
        knip.run!(context([], { root: upath.join(temp.path, 'bare'), isForced: true }))
      ).resolves.toBeUndefined()
    })
  })
})
