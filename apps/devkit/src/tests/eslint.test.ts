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
    files: ['a.ts', 'b.ts'],
    isEverything: false,
    isFix: false,
    toolArgs: [],
    stopSignal,
    log,
    ...more,
  } as TaskContext
}

const CACHE_ARGS = ['--cache', '--cache-strategy', 'content', '--cache-location', '.cache/eslint/.eslintcache']

describe(eslint.name, () => {
  it('should start eslint itself, errors only, on the files, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context()
    await eslint.run!(ctx)
    expect(runNpmBin).toHaveBeenCalledExactlyOnceWith('eslint', ['--quiet', ...CACHE_ARGS, 'a.ts', 'b.ts'], {
      cwd: '/repo',
      cancelSignal: ctx.stopSignal,
      reject: false,
      onLine: ctx.log.line,
    })
    expect(lines).toEqual([`eslint --quiet ${CACHE_ARGS.join(' ')} <2 files>`])
  })

  it('should fix with fix, and lint every file with no path when everything is to be run', async () => {
    await eslint.run!(context({ isFix: true, isEverything: true }))
    expect(vi.mocked(runNpmBin).mock.calls[0].slice(0, 2)).toEqual(['eslint', ['--fix', ...CACHE_ARGS]])
    expect(lines).toEqual([`eslint --fix ${CACHE_ARGS.join(' ')}`])
  })

  it('should take arguments for eslint, after its own and before the paths, and show them', async () => {
    expect(eslint.takesToolArgs).toBe(true)
    await eslint.run!(context({ toolArgs: ['--max-warnings', '0'] }))
    expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual([
      '--quiet',
      ...CACHE_ARGS,
      '--max-warnings',
      '0',
      'a.ts',
      'b.ts',
    ])
    expect(lines).toEqual([`eslint --quiet ${CACHE_ARGS.join(' ')} --max-warnings 0 <2 files>`])
  })

  it('should run nothing for no file', async () => {
    await eslint.run!(context({ files: [] }))
    expect(runNpmBin).not.toHaveBeenCalled()
  })

  it('should fail as eslint does', async () => {
    const ctx = context()
    vi.mocked(runNpmBin).mockResolvedValueOnce({ failed: true, exitCode: 1 } as never)
    await expect(eslint.run!(ctx)).rejects.toThrow('eslint failed with exit code 1')
  })
})
