import type { Task } from '@bemoje/tasks/Task'
import type { TaskContext } from '@bemoje/tasks/TaskContext'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import fs from 'fs-extra'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { typecheck } from '../tasks/typecheck'
import upath from 'upath'
import { useTempRootWithCaches } from './helpers/useTempRootWithCaches'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runNpmBin', () => {
  return {
    runNpmBin: vi.fn(async () => {
      return { failed: false }
    }),
  }
})
// Two projects, and the checker tsc unless a test sets another
const checker = vi.hoisted(() => {
  return { name: 'tsc' }
})
vi.mock('../../../../repo.config.ts', async (importOriginal) => {
  const { default: repo } = await importOriginal<typeof import('../../../../repo.config.ts')>()
  const typescript = {
    ...repo.tools.typescript,
    projects: ['tsconfig.json', 'tsconfig.other.json'],
    get checker() {
      return checker.name
    },
  }
  return { default: { ...repo, tools: { ...repo.tools, typescript } } }
})

const lines: string[] = []
const nameOf = (task: Task) => {
  return task.name
}

const context = (toolArgs: string[] = [], more: Partial<TaskContext> = {}) => {
  checker.name = 'tsc'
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
    ...more,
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
    checker.name = 'vue-tsc'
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

  it('should declare no input or config files, so that the record skips it never and its cache decides', () => {
    expect(typecheck.inputFiles).toBeUndefined()
    expect(typecheck.configFiles).toBeUndefined()
  })

  it('should start after every fixer of the run, with fix or without', () => {
    expect(typecheck.after.map(nameOf)).toEqual(['missing-dependencies', 'readme', 'eslint', 'prettier'])
  })

  describe('the build info files', () => {
    const temp = useTempRootWithCaches()
    // The root tsconfig names the file, as the root tsconfig.json of this repo does; the other project extends it
    // and names another
    const BUILD_INFO = ['.cache/tsc/tsconfig.tsbuildinfo', '.cache/tsc/other.tsbuildinfo']
    beforeEach(() => {
      fs.outputJsonSync(upath.join(temp.path, 'tsconfig.json'), {
        compilerOptions: { incremental: true, tsBuildInfoFile: BUILD_INFO[0] },
      })
      fs.outputJsonSync(upath.join(temp.path, 'tsconfig.other.json'), {
        extends: './tsconfig.json',
        compilerOptions: { tsBuildInfoFile: BUILD_INFO[1] },
      })
      for (const file of BUILD_INFO) {
        fs.outputFileSync(upath.join(temp.path, file), 'built')
      }
    })
    const buildInfoLeft = () => {
      return BUILD_INFO.filter((file) => {
        return fs.existsSync(upath.join(temp.path, file))
      })
    }

    it('should delete the build info file that tsBuildInfoFile of each project names before tsc starts when the run is forced, and it only', async () => {
      let leftWhenStarted: string[] = []
      vi.mocked(runNpmBin).mockImplementationOnce(() => {
        leftWhenStarted = buildInfoLeft()
        return { failed: false } as never
      })
      await typecheck.run!(context([], { root: temp.path, isForced: true }))
      expect(leftWhenStarted).toEqual([])
      expect(buildInfoLeft()).toEqual([])
      expect(temp.cachesLeft()).toEqual(['eslint', 'prettier', 'knip', 'tsc', 'tasks', 'vitest'])
      expect(lines.slice(0, 2)).toEqual([
        'Forced: deleting the cache .cache/tsc/tsconfig.tsbuildinfo',
        'Forced: deleting the cache .cache/tsc/other.tsbuildinfo',
      ])
      expect(runNpmBin).toHaveBeenCalledTimes(2)
    })

    it('should run with the same arguments forced as not forced', async () => {
      await typecheck.run!(context(['--extendedDiagnostics'], { root: temp.path }))
      const unforced = vi.mocked(runNpmBin).mock.calls.map(([, args]) => {
        return args
      })
      await typecheck.run!(context(['--extendedDiagnostics'], { root: temp.path, isForced: true }))
      expect(
        vi.mocked(runNpmBin).mock.calls.map(([, args]) => {
          return args
        })
      ).toEqual(unforced)
    })

    it('should not delete the build info file when the run is not forced', async () => {
      await typecheck.run!(context([], { root: temp.path }))
      expect(buildInfoLeft()).toEqual(BUILD_INFO)
    })

    it('should find no build info file to delete in a forced run of a project that names none', async () => {
      fs.outputJsonSync(upath.join(temp.path, 'tsconfig.json'), { compilerOptions: {} })
      fs.outputJsonSync(upath.join(temp.path, 'tsconfig.other.json'), { compilerOptions: {} })
      await typecheck.run!(context([], { root: temp.path, isForced: true }))
      expect(buildInfoLeft()).toEqual(BUILD_INFO)
      expect(
        lines.some((line) => {
          return line.startsWith('Forced')
        })
      ).toBe(false)
    })
  })
})
