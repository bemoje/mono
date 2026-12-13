import type { TaskContext } from '@bemoje/tasks/TaskContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { test } from '../tasks/test'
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
    files: ['a.test.ts'],
    isEverything: false,
    toolArgs: [],
    stopSignal,
    log,
    ...more,
  } as TaskContext
}
const options = (ctx: TaskContext) => {
  return { cwd: '/repo', cancelSignal: ctx.stopSignal, reject: false, onLine: ctx.log.line }
}

describe(test.name, () => {
  it('should start vitest itself, once, on the test files, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context()
    await test.run!(ctx)
    expect(runNpmBin).toHaveBeenCalledExactlyOnceWith(
      'vitest',
      ['--reporter=agent', '--run', 'a.test.ts'],
      options(ctx)
    )
    expect(lines).toEqual(['vitest --reporter=agent --run <1 file>'])
  })

  it('should take arguments for vitest, after its own and before the paths, and show them', async () => {
    expect(test.takesToolArgs).toBe(true)
    await test.run!(context({ toolArgs: ['-t', 'swap'] }))
    expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual(['--reporter=agent', '--run', '-t', 'swap', 'a.test.ts'])
    expect(lines).toEqual(['vitest --reporter=agent --run -t swap <1 file>'])
  })

  it('should run every test with no path when everything is to be run, and nothing for no file', async () => {
    await test.run!(context({ isEverything: true }))
    expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual(['--reporter=agent', '--run'])
    await test.run!(context({ files: [] }))
    expect(runNpmBin).not.toHaveBeenCalled()
  })

  it('should fail as vitest does', async () => {
    const ctx = context()
    vi.mocked(runNpmBin).mockResolvedValueOnce({ failed: true, isCanceled: true } as never)
    await expect(test.run!(ctx)).rejects.toThrow('vitest was stopped')
  })
})
