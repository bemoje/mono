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
    selection: [],
    isFix: false,
    isForced: false,
    toolArgs: [],
    stopSignal,
    log,
    ...more,
  } as TaskContext
}
const cache = [
  '--config',
  'prettier.config.ts',
  '--cache',
  '--cache-strategy',
  'content',
  '--cache-location',
  '.cache/prettier/.prettier-cache',
]
const own = [...cache, '--ignore-unknown', '--no-error-on-unmatched-pattern']

describe(prettier.name, () => {
  it('should start prettier itself, checking the whole repo, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context()
    await prettier.run!(ctx)
    expect(runNpmBin).toHaveBeenCalledExactlyOnceWith('prettier', [...own, '--check', '.'], {
      cwd: '/repo',
      cancelSignal: ctx.stopSignal,
      reject: false,
      onLine: ctx.log.line,
    })
    expect(lines).toEqual(['prettier --check .'])
  })

  it('should write with fix', async () => {
    await prettier.run!(context({ isFix: true }))
    expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual([...own, '--write', '--list-different', '.'])
    expect(lines).toEqual(['prettier --write --list-different .'])
  })

  it('should take arguments for prettier, after its own and before the paths, and show them', async () => {
    expect(prettier.takesToolArgs).toBe(true)
    await prettier.run!(context({ selection: ['a.ts'], toolArgs: ['--log-level', 'warn'] }))
    expect(vi.mocked(runNpmBin).mock.calls[0][1]).toEqual([...own, '--check', '--log-level', 'warn', 'a.ts'])
    expect(lines).toEqual(['prettier --check --log-level warn a.ts'])
  })

  it.todo('should narrow the run to the globs of the person, and leave out those with a ! in front')

  it.todo('should declare no input or config files')

  it.todo('should start after the fixers and ESLint')

  it('should fail as prettier does', async () => {
    const ctx = context()
    vi.mocked(runNpmBin).mockResolvedValueOnce({ failed: true, exitCode: 2 } as never)
    await expect(prettier.run!(ctx)).rejects.toThrow('prettier failed with exit code 2')
  })

  it.todo('should delete .cache/prettier first when the run is forced, and with it only')
  it.todo('should not delete the cache when the run is not forced')
})
