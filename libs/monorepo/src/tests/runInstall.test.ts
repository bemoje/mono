import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPackageManager } from '../getPackageManager'
import { it } from 'vitest'
import { runInstall } from '../runInstall'
import { runProgram } from '@bemoje/node/runProgram'
import { vi } from 'vitest'

vi.mock('@bemoje/node/runProgram', () => {
  return {
    runProgram: vi.fn(async () => {
      return { exitCode: 0 }
    }),
  }
})

describe(runInstall.name, () => {
  it('should install by the package manager of the repo, from the lock file as it is when frozen', async () => {
    const cwd = process.cwd()
    await runInstall({ cwd, stdio: 'inherit' })
    const { program, args } = getPackageManager().install()
    expect(runProgram).toHaveBeenLastCalledWith(program, args, { cwd, stdio: 'inherit' })
    await runInstall({ frozen: true })
    expect(vi.mocked(runProgram).mock.lastCall![1]).toEqual(getPackageManager().install({ frozen: true }).args)
    await runInstall()
    expect(vi.mocked(runProgram).mock.lastCall![1]).toEqual(getPackageManager().install().args)
  })
})
