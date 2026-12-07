import type { TaskContext } from '@bemoje/tasks/TaskContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { testCoverage } from '../tasks/testCoverage'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runNpmBin', () => {
  return {
    runNpmBin: vi.fn(async () => {
      return { failed: false }
    }),
  }
})

const lines: string[] = []
const context = (toolArgs: string[] = []) => {
  lines.length = 0
  vi.mocked(runNpmBin).mockClear()
  const log = { log: (line: string) => lines.push(line), line: vi.fn() }
  return {
    root: '/repo',
    files: ['a.test.ts'],
    toolArgs,
    stopSignal: new AbortController().signal,
    log,
  } as unknown as TaskContext
}

describe(testCoverage.name, () => {
  it('should start vitest itself on every test, with coverage, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context()
    await testCoverage.run!(ctx)
    expect(runNpmBin).toHaveBeenCalledExactlyOnceWith('vitest', ['--reporter=agent', '--coverage', '--run'], {
      cwd: '/repo',
      cancelSignal: ctx.stopSignal,
      reject: false,
      onLine: ctx.log.line,
    })
    expect(lines).toEqual(['vitest --reporter=agent --coverage --run'])
  })

  it('should take arguments for vitest, after its own, and show them', async () => {
    expect(testCoverage.takesToolArgs).toBe(true)
    await testCoverage.run!(context(['--bail', '1']))
    expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual([
      '--reporter=agent',
      '--coverage',
      '--run',
      '--bail',
      '1',
    ])
    expect(lines).toEqual(['vitest --reporter=agent --coverage --run --bail 1'])
  })

  it('should fail as vitest does', async () => {
    vi.mocked(runNpmBin).mockResolvedValueOnce({ failed: true, exitCode: 1 } as never)
    await expect(testCoverage.run!(context())).rejects.toThrow('vitest failed with exit code 1')
  })
})
