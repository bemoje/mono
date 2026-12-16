import type { TaskContext } from '@bemoje/tasks/TaskContext'
import { describe } from 'vitest'
import { eslint } from '../tasks/eslint'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runNpmBin } from '@bemoje/run/runNpmBin'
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

  it.todo('should narrow the run to the globs of the person, and leave out those with a ! in front')

  it.todo('should declare no input or config files')

  it.todo('should start after the fixers it follows')

  it('should fail as eslint does', async () => {
    const ctx = context()
    vi.mocked(runNpmBin).mockResolvedValueOnce({ failed: true, exitCode: 1 } as never)
    await expect(eslint.run!(ctx)).rejects.toThrow('eslint failed with exit code 1')
  })

  it.todo('should delete .cache/eslint first when the run is forced, and with it only')
  it.todo('should not delete the cache when the run is not forced')
})
