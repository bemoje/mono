import type { TaskContext } from '@bemoje/tasks/TaskContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { knip } from './knip'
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
const context = () => {
  const log = { log: (line: string) => lines.push(line), line: vi.fn() }
  return { root: '/repo', stopSignal: new AbortController().signal, log } as unknown as TaskContext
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

  it('should fail as knip does', async () => {
    vi.mocked(runNpmBin).mockResolvedValueOnce({ failed: true, exitCode: 1 } as never)
    await expect(knip.run!(context())).rejects.toThrow('knip failed with exit code 1')
  })
})
