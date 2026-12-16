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
// The projects of repo.config.ts, and its checker, which is none unless a test sets it
const repo = vi.hoisted(() => {
  return { checker: undefined as string | undefined }
})
vi.mock('../lib/repoGlobs', () => {
  return {
    repoGlobsOf: () => {
      return {
        config: {
          tools: { typescript: { projects: ['tsconfig.json', 'tsconfig.other.json'], checker: repo.checker } },
        },
      }
    },
  }
})

const lines: string[] = []
const context = (toolArgs: string[] = []) => {
  repo.checker = undefined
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

  it('should start vue-tsc, from its own package, where repo.config.ts names it the checker', async () => {
    const ctx = context()
    repo.checker = 'vue-tsc'
    await typecheck.run!(ctx)
    expect(vi.mocked(runNpmBin).mock.calls[0]).toEqual([
      'vue-tsc',
      ['-p', 'tsconfig.json', '--noEmit'],
      expect.objectContaining({ of: 'vue-tsc' }),
    ])
    expect(lines[0]).toBe('vue-tsc -p tsconfig.json --noEmit')
    vi.mocked(runNpmBin).mockResolvedValueOnce({ failed: true, exitCode: 1 } as never)
    await expect(typecheck.run!(ctx)).rejects.toThrow('vue-tsc -p tsconfig.json failed with exit code 1')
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

  it.todo('should declare no input or config files')

  it.todo('should start after the fixers of the run')

  it.todo(
    'should delete the build info file that tsBuildInfoFile of each project names first when the run is forced, and it only'
  )
  it.todo('should not delete the build info file when the run is not forced')
})
