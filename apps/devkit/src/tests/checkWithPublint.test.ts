import type { WorkspaceLog } from '../lib/workspaceLog'
import { beforeEach } from 'vitest'
import { checkWithPublint } from '../lib/checkWithPublint'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { runProgram } from '@bemoje/run/runProgram'
import upath from 'upath'
import { vi } from 'vitest'

// npm packs a tarball into the folder it is given and publint finds nothing, unless a test says otherwise
const programs = { npmExitCode: 0, npmPacks: true, publintExitCode: 0 }
vi.mock('@bemoje/run/runNpmBin', () => {
  return {
    runNpmBin: vi.fn(async () => {
      return { failed: programs.publintExitCode !== 0, exitCode: programs.publintExitCode }
    }),
  }
})
vi.mock('@bemoje/run/runProgram', () => {
  return {
    runProgram: vi.fn(async (_program: string, args: string[]) => {
      if (programs.npmPacks) {
        fs.outputFileSync(upath.join(args[args.indexOf('--pack-destination') + 1], 'app-1.0.0.tgz'), '')
      }
      return { failed: programs.npmExitCode !== 0, exitCode: programs.npmExitCode, stderr: 'npm error EPACK' }
    }),
  }
})

describe(checkWithPublint.name, () => {
  const log: WorkspaceLog = { log: vi.fn(), error: vi.fn(), line: vi.fn() }
  const npmCalls = () => {
    return vi.mocked(runProgram).mock.calls
  }
  const publintCalls = () => {
    return vi.mocked(runNpmBin).mock.calls
  }

  beforeEach(() => {
    Object.assign(programs, { npmExitCode: 0, npmPacks: true, publintExitCode: 0 })
    vi.clearAllMocks()
  })

  it('should give publint the tarball that npm packed from the build, so that publint starts no package manager', async () => {
    expect(await checkWithPublint('/repo/apps/app/dist', log)).toBeUndefined()
    const [[npm, npmArgs, npmOptions]] = npmCalls()
    expect(npm).toBe('npm')
    expect(npmArgs!.slice(0, 2)).toEqual(['pack', '--pack-destination'])
    expect(npmArgs).toContain('--ignore-scripts')
    expect(npmOptions).toMatchObject({ cwd: '/repo/apps/app/dist' })
    const [[publint, publintArgs]] = publintCalls()
    expect(publint).toBe('publint')
    expect(publintArgs).toEqual([upath.join(npmArgs![2], 'app-1.0.0.tgz'), '--level', 'warning'])
  })

  it('should remove the folder of the tarball, also when publint found problems', async () => {
    programs.publintExitCode = 1
    expect(await checkWithPublint('/repo/apps/app/dist', log)).toBe('publint found problems in the packed package')
    expect(fs.existsSync(npmCalls()[0][1]![2])).toBe(false)
  })

  it('should fail with what npm wrote, and not start publint, when npm fails to pack', async () => {
    programs.npmExitCode = 1
    expect(await checkWithPublint('/repo/apps/app/dist', log)).toBe('npm pack failed with exit code 1')
    expect(log.error).toHaveBeenCalledWith('npm error EPACK')
    expect(publintCalls()).toEqual([])
  })

  it('should fail when npm packed no tarball', async () => {
    programs.npmPacks = false
    expect(await checkWithPublint('/repo/apps/app/dist', log)).toBe('npm pack wrote no tarball')
    expect(publintCalls()).toEqual([])
  })
})
