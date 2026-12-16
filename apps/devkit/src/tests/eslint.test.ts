import type { Task } from '@bemoje/tasks/Task'
import type { TaskContext } from '@bemoje/tasks/TaskContext'
import { describe } from 'vitest'
import { eslint } from '../tasks/eslint'
import { expect } from 'vitest'
import { it } from 'vitest'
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
const context = (more: Partial<TaskContext> = {}) => {
  lines.length = 0
  vi.mocked(runNpmBin).mockClear()
  const log = {
    log: (line: string) => {
      return lines.push(line)
    },
    line: vi.fn(),
  }
  const stopSignal = new AbortController().signal
  return {
    root: '/repo',
    selection: [],
    isFix: false,
    isForced: false,
    toolArgs: [],
    stopSignal,
    log,
    ...more,
  } as TaskContext
}

const nameOf = (task: Task) => {
  return task.name
}

const UNMATCHED = ['--no-error-on-unmatched-pattern']
const CACHE_ARGS = ['--cache', '--cache-strategy', 'content', '--cache-location', '.cache/eslint/.eslintcache']

describe(eslint.name, () => {
  it('should start eslint itself on the whole repo, errors only, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context()
    await eslint.run!(ctx)
    expect(runNpmBin).toHaveBeenCalledExactlyOnceWith('eslint', ['--quiet', ...CACHE_ARGS, ...UNMATCHED], {
      cwd: '/repo',
      cancelSignal: ctx.stopSignal,
      reject: false,
      onLine: ctx.log.line,
    })
    expect(lines).toEqual([`eslint --quiet ${CACHE_ARGS.join(' ')} ${UNMATCHED.join(' ')}`])
  })

  it('should fix with fix', async () => {
    await eslint.run!(context({ isFix: true }))
    expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual(['--fix', ...CACHE_ARGS, ...UNMATCHED])
  })

  it('should take arguments for eslint, after its own and before the paths, and show them', async () => {
    expect(eslint.takesToolArgs).toBe(true)
    await eslint.run!(context({ selection: ['libs/a'], toolArgs: ['--max-warnings', '0'] }))
    expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual([
      '--quiet',
      ...CACHE_ARGS,
      ...UNMATCHED,
      '--max-warnings',
      '0',
      'libs/a',
    ])
    expect(lines).toEqual([
      `eslint --quiet ${CACHE_ARGS.join(' ')} ${UNMATCHED.join(' ')} --max-warnings 0 libs/a`,
    ])
  })

  it('should narrow the run to the globs of the person, and leave out those with a ! in front', async () => {
    await eslint.run!(context({ selection: ['libs/string/**', '!libs/string/src/old/', '!libs/string/a.ts'] }))
    expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual([
      '--quiet',
      ...CACHE_ARGS,
      ...UNMATCHED,
      '--ignore-pattern',
      'libs/string/src/old',
      '--ignore-pattern',
      'libs/string/src/old/**',
      '--ignore-pattern',
      'libs/string/a.ts',
      '--ignore-pattern',
      'libs/string/a.ts/**',
      'libs/string/**',
    ])
  })

  it('should give a path to none when the person gives only globs with a !: eslint lints every file but those', async () => {
    await eslint.run!(context({ selection: ['!libs/a/**'] }))
    expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual([
      '--quiet',
      ...CACHE_ARGS,
      ...UNMATCHED,
      '--ignore-pattern',
      'libs/a/**',
    ])
  })

  it('should declare no input or config files, so that the record skips it never and its cache decides', () => {
    expect(eslint.inputFiles).toBeUndefined()
    expect(eslint.configFiles).toBeUndefined()
  })

  it('should start after the fixers it follows, and after them only when fix is on', () => {
    expect(eslint.fixable?.after?.map(nameOf)).toEqual(['missing-dependencies', 'readme'])
    expect(eslint.after).toEqual([])
  })

  it('should fail as eslint does', async () => {
    const ctx = context()
    vi.mocked(runNpmBin).mockResolvedValueOnce({ failed: true, exitCode: 1 } as never)
    await expect(eslint.run!(ctx)).rejects.toThrow('eslint failed with exit code 1')
  })

  describe('the cache', () => {
    const temp = useTempRootWithCaches()

    it('should delete .cache/eslint before eslint starts when the run is forced, and with it only', async () => {
      let leftWhenStarted: string[] = []
      vi.mocked(runNpmBin).mockImplementationOnce(() => {
        leftWhenStarted = temp.cachesLeft()
        return { failed: false } as never
      })
      const ctx = context({ root: temp.path, isForced: true })
      await eslint.run!(ctx)
      expect(leftWhenStarted).toEqual(['prettier', 'knip', 'tsc', 'tasks', 'vitest'])
      expect(temp.cachesLeft()).toEqual(['prettier', 'knip', 'tsc', 'tasks', 'vitest'])
      expect(lines[0]).toBe('Forced: deleting the cache .cache/eslint')
      expect(runNpmBin).toHaveBeenCalledOnce()
    })

    it('should run with the same arguments forced as not forced', async () => {
      await eslint.run!(context({ root: temp.path, selection: ['libs/a'] }))
      const unforced = vi.mocked(runNpmBin).mock.calls[0][1]
      await eslint.run!(context({ root: temp.path, selection: ['libs/a'], isForced: true }))
      expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual(unforced)
    })

    it('should not delete the cache when the run is not forced', async () => {
      await eslint.run!(context({ root: temp.path }))
      expect(temp.cachesLeft()).toEqual(['eslint', 'prettier', 'knip', 'tsc', 'tasks', 'vitest'])
    })

    it('should delete the cache of a forced run that fails too, before it fails', async () => {
      vi.mocked(runNpmBin).mockResolvedValueOnce({ failed: true, exitCode: 1 } as never)
      await expect(eslint.run!(context({ root: temp.path, isForced: true }))).rejects.toThrow('eslint failed')
      expect(temp.cachesLeft()).not.toContain('eslint')
    })

    it('should find no cache to delete in a forced run of a root that has none', async () => {
      const bare = context({ root: upath.join(temp.path, 'bare'), isForced: true })
      await expect(eslint.run!(bare)).resolves.toBeUndefined()
    })
  })
})
