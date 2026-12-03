import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPackageManager } from '../getPackageManager'
import { it } from 'vitest'
import { runPackage } from '../runPackage'
import { runProgram } from '@bemoje/node/runProgram'
import { vi } from 'vitest'

vi.mock('@bemoje/node/runProgram', () => {
  return {
    runProgram: vi.fn(async () => {
      return { exitCode: 0 }
    }),
  }
})

describe(runPackage.name, () => {
  it('should fetch and run a package by the package manager of the repo, its bin as given, with the options of the run', async () => {
    const cwd = process.cwd()
    await runPackage('@arethetypeswrong/cli', ['--pack', '.'], { cwd, bin: 'attw', throwOnFailure: true })
    const { program, args } = getPackageManager().package('@arethetypeswrong/cli', ['--pack', '.'], 'attw')
    expect(runProgram).toHaveBeenLastCalledWith(program, args, { cwd, throwOnFailure: true })
    await runPackage('publint')
    expect(vi.mocked(runProgram).mock.lastCall![1]).toEqual(getPackageManager().package('publint').args)
  })
})
