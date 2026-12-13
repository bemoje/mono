import type { TaskContext } from '@bemoje/tasks/TaskContext'
import { checkCoverage } from '../commands/missing_coverage_files'
import { coverage } from '../tasks/coverage'
import { describe } from 'vitest'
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
vi.mock('../commands/missing_coverage_files', () => {
  return { checkCoverage: vi.fn(async () => {}) }
})

const lines: string[] = []
const context = (toolArgs: string[] = []) => {
  lines.length = 0
  vi.mocked(runNpmBin).mockClear()
  vi.mocked(checkCoverage).mockClear()
  const log = {
    log: (line: string) => {
      return lines.push(line)
    },
    line: vi.fn(),
  }
  return {
    root: '/repo',
    files: ['a.test.ts'],
    toolArgs,
    stopSignal: new AbortController().signal,
    log,
  } as unknown as TaskContext
}

describe(coverage.name, () => {
  it('should start vitest itself on every test, with coverage, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context()
    await coverage.run!(ctx)
    expect(runNpmBin).toHaveBeenCalledExactlyOnceWith(
      'vitest',
      ['--reporter=agent', '--coverage', '--run', '--bail', '1'],
      {
        cwd: '/repo',
        cancelSignal: ctx.stopSignal,
        reject: false,
        onLine: ctx.log.line,
      }
    )
    expect(lines).toEqual(['vitest --reporter=agent --coverage --run --bail 1'])
  })

  it('should check the coverage after the run', async () => {
    await coverage.run!(context())
    expect(checkCoverage).toHaveBeenCalledOnce()
  })

  it('should fail as the check does', async () => {
    vi.mocked(checkCoverage).mockRejectedValueOnce(new Error('1 files with missing coverage found.'))
    await expect(coverage.run!(context())).rejects.toThrow('1 files with missing coverage found.')
  })

  it('should take arguments for vitest, after its own, and show them, and then not check', async () => {
    expect(coverage.takesToolArgs).toBe(true)
    await coverage.run!(context(['-t', 'swap']))
    expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual([
      '--reporter=agent',
      '--coverage',
      '--run',
      '--bail',
      '1',
      '-t',
      'swap',
    ])
    expect(lines).toEqual([
      'vitest --reporter=agent --coverage --run --bail 1 -t swap',
      'Not checked: arguments for vitest were given.',
    ])
    expect(checkCoverage).not.toHaveBeenCalled()
  })

  it('should fail as vitest does, and not check', async () => {
    vi.mocked(runNpmBin).mockResolvedValueOnce({ failed: true, exitCode: 1 } as never)
    await expect(coverage.run!(context())).rejects.toThrow('vitest failed with exit code 1')
    expect(checkCoverage).not.toHaveBeenCalled()
  })
})
