import type { TaskContext } from '@bemoje/tasks/TaskContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { typecheck } from '../tasks/typecheck'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runNpmBin', () => {
  return {
    runNpmBin: vi.fn(async () => {
      return { failed: false }
    }),
  }
})
// The projects of repo.config.ts
vi.mock('../lib/repoGlobs', () => {
  return {
    repoGlobsOf: () => {
      return { config: { tools: { typescript: { projects: ['tsconfig.json', 'tsconfig.other.json'] } } } }
    },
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
  return { root: '/repo', toolArgs, stopSignal: new AbortController().signal, log } as unknown as TaskContext
}

describe(typecheck.name, () => {
  it('should start tsc itself on each project of repo.config.ts, one after the other, in the root, with the stop signal, its lines to the log', async () => {
    const ctx = context()
    await typecheck.run!(ctx)
    const options = {
      of: 'typescript',
      cwd: '/repo',
      cancelSignal: ctx.stopSignal,
      reject: false,
      onLine: ctx.log.line,
    }
    expect(vi.mocked(runNpmBin).mock.calls).toEqual([
      ['tsc', ['-p', 'tsconfig.json', '--noEmit'], options],
      ['tsc', ['-p', 'tsconfig.other.json', '--noEmit'], options],
    ])
    expect(lines).toEqual(['tsc -p tsconfig.json --noEmit', 'tsc -p tsconfig.other.json --noEmit'])
  })

  it('should take arguments for tsc, after its own, for each project, and show them', async () => {
    expect(typecheck.takesToolArgs).toBe(true)
    await typecheck.run!(context(['--extendedDiagnostics']))
    expect(
      vi.mocked(runNpmBin).mock.calls.map(([, args]) => {
        return args
      })
    ).toEqual([
      ['-p', 'tsconfig.json', '--noEmit', '--extendedDiagnostics'],
      ['-p', 'tsconfig.other.json', '--noEmit', '--extendedDiagnostics'],
    ])
    expect(lines).toEqual([
      'tsc -p tsconfig.json --noEmit --extendedDiagnostics',
      'tsc -p tsconfig.other.json --noEmit --extendedDiagnostics',
    ])
  })

  it('should fail as tsc does, and check no project after one that fails', async () => {
    const ctx = context()
    vi.mocked(runNpmBin).mockResolvedValueOnce({ failed: true, exitCode: 2 } as never)
    await expect(typecheck.run!(ctx)).rejects.toThrow('tsc -p tsconfig.json failed with exit code 2')
    expect(runNpmBin).toHaveBeenCalledOnce()
  })
})
