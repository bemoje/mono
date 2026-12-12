import type { TaskContext } from '@bemoje/tasks/TaskContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { prettier } from '../tasks/prettier'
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
    files: ['a.ts', 'b.md'],
    isEverything: false,
    isFix: false,
    toolArgs: [],
    stopSignal,
    log,
    ...more,
  } as TaskContext
}
const cache = ['--cache', '--cache-strategy', 'content', '--cache-location', '.cache/prettier/.prettier-cache']

describe(prettier.name, () => {
  it('should start prettier itself, checking the files, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context()
    await prettier.run!(ctx)
    expect(runNpmBin).toHaveBeenCalledExactlyOnceWith(
      'prettier',
      [...cache, '--ignore-unknown', '--check', 'a.ts', 'b.md'],
      { cwd: '/repo', cancelSignal: ctx.stopSignal, reject: false, onLine: ctx.log.line }
    )
    expect(lines).toEqual(['prettier --check <2 files>'])
  })

  it('should write with fix, and work on every file by `.` when everything is to be run', async () => {
    await prettier.run!(context({ isFix: true, isEverything: true }))
    expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual([
      ...cache,
      '--ignore-unknown',
      '--write',
      '--list-different',
      '.',
    ])
    expect(lines).toEqual(['prettier --write --list-different .'])
  })

  it('should take arguments for prettier, after its own and before the paths, and show them', async () => {
    expect(prettier.takesToolArgs).toBe(true)
    await prettier.run!(context({ toolArgs: ['--log-level', 'warn'] }))
    expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual([
      ...cache,
      '--ignore-unknown',
      '--check',
      '--log-level',
      'warn',
      'a.ts',
      'b.md',
    ])
    expect(lines).toEqual(['prettier --check --log-level warn <2 files>'])
  })

  it('should run nothing for no file', async () => {
    await prettier.run!(context({ files: [] }))
    expect(runNpmBin).not.toHaveBeenCalled()
  })

  it('should fail as prettier does', async () => {
    const ctx = context()
    vi.mocked(runNpmBin).mockResolvedValueOnce({ failed: true, exitCode: 2 } as never)
    await expect(prettier.run!(ctx)).rejects.toThrow('prettier failed with exit code 2')
  })
})
