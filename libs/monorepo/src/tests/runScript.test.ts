import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPackageManager } from '../getPackageManager'
import { it } from 'vitest'
import { runProgram } from '@bemoje/node/runProgram'
import { runScript } from '../runScript'
import { vi } from 'vitest'

vi.mock('@bemoje/node/runProgram', () => {
  return {
    runProgram: vi.fn(async () => {
      return { exitCode: 0 }
    }),
  }
})

describe(runScript.name, () => {
  it('should run a script by the package manager of the repo it runs in, with the options of the run', async () => {
    const signal = new AbortController().signal
    const onLine = () => {}
    expect(await runScript('test', ['a.test.ts'], { cwd: process.cwd(), signal, onLine })).toEqual({ exitCode: 0 })
    const { program, args } = getPackageManager().script('test', ['a.test.ts'])
    expect(runProgram).toHaveBeenLastCalledWith(program, args, { cwd: process.cwd(), signal, onLine })
    await runScript('typecheck')
    expect(vi.mocked(runProgram).mock.lastCall![1]).toEqual(getPackageManager().script('typecheck').args)
  })
})
