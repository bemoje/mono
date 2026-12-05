import type { TaskContext } from '@bemoje/tasks/TaskContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { testCoverage } from './testCoverage'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runNpmBin', () => {
  return {
    runNpmBin: vi.fn(async () => {
      return { failed: false }
    }),
  }
})

const lines: string[] = []
const context = () => {
  const log = { log: (line: string) => lines.push(line), line: vi.fn() }
  return {
    root: '/repo',
    files: ['a.test.ts'],
    stopSignal: new AbortController().signal,
    log,
  } as unknown as TaskContext
}

describe(testCoverage.name, () => {
  it('should start vitest itself on every test, with coverage, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context()
    await testCoverage.run!(ctx)
    expect(runNpmBin).toHaveBeenCalledExactlyOnceWith(
      'vitest',
      ['--cache', '--reporter=agent', '--silent=passed-only', '--coverage', '--run'],
      { cwd: '/repo', cancelSignal: ctx.stopSignal, reject: false, onLine: ctx.log.line }
    )
    expect(lines).toEqual(['vitest --cache --reporter=agent --silent=passed-only --coverage --run'])
  })

  it('should fail as vitest does', async () => {
    vi.mocked(runNpmBin).mockResolvedValueOnce({ failed: true, exitCode: 1 } as never)
    await expect(testCoverage.run!(context())).rejects.toThrow('vitest failed with exit code 1')
  })
})
