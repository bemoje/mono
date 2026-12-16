import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runDlx } from '@bemoje/run/runDlx'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { runProgram } from '@bemoje/run/runProgram'
import { runRepoProgram } from '../runRepoProgram'
import { vi } from 'vitest'

// The functions of `@bemoje/run`, asked what they were given: the programs themselves are not started
const ran = { exitCode: 0 }
vi.mock('@bemoje/run/runProgram', () => {
  return {
    runProgram: vi.fn(async () => {
      return ran
    }),
  }
})
vi.mock('@bemoje/run/runNpmBin', () => {
  return {
    runNpmBin: vi.fn(async () => {
      return ran
    }),
  }
})
vi.mock('@bemoje/run/runDlx', () => {
  return {
    runDlx: vi.fn(async () => {
      return ran
    }),
  }
})

describe(runRepoProgram.name, () => {
  beforeEach(() => {
    return vi.clearAllMocks()
  })

  it('should start a program on the PATH by its command, the declared arguments first', async () => {
    expect(await runRepoProgram('editor', ['file.ts'], { cwd: '/repo' })).toBe(ran)
    expect(runProgram).toHaveBeenLastCalledWith('code', ['-w', 'file.ts'], { cwd: '/repo' })
    await runRepoProgram('npm', ['view', 'x'])
    expect(runProgram).toHaveBeenLastCalledWith('npm', ['view', 'x'], {})
  })

  it('should start the bin of an installed package, of its package or of its own name', async () => {
    await runRepoProgram('changeset', ['status'], { reject: false })
    expect(runNpmBin).toHaveBeenLastCalledWith('changeset', ['status'], { reject: false, of: '@changesets/cli' })
    await runRepoProgram('tsup')
    expect(runNpmBin).toHaveBeenLastCalledWith('tsup', [], { of: 'tsup' })
  })

  it('should fetch a package that is not installed for the run, and start its bin', async () => {
    await runRepoProgram('attw', ['--pack'])
    expect(runDlx).toHaveBeenLastCalledWith('@arethetypeswrong/cli', ['--pack'], { bin: 'attw' })
    await runRepoProgram('publint', ['--strict'])
    expect(runDlx).toHaveBeenLastCalledWith('publint', ['--strict'], { bin: 'publint' })
  })
})
