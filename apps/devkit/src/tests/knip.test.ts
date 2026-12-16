import type { TaskContext } from '@bemoje/tasks/TaskContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { knip } from '../tasks/knip'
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
const context = (toolArgs: string[] = []) => {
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

  it.todo('should declare no input or config files')

  it.todo('should start after the fixers of the run')

  it('should fail as knip does', async () => {
    vi.mocked(runNpmBin).mockResolvedValueOnce({ failed: true, exitCode: 1 } as never)
    await expect(knip.run!(context())).rejects.toThrow('knip failed with exit code 1')
  })

  it.todo('should delete .cache/knip first when the run is forced, and with it only')
  it.todo('should not delete the cache when the run is not forced')
})
