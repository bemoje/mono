import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { run } from '../run'
import { runSync } from '../runSync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => expectTypeOf(check).toBeFunction()

describe('run and runSync type inference', () => {
  it('should infer the result as execa does, from the options', () => {
    typeOnly(async () => {
      expectTypeOf((await run('git', ['status'])).stdout).toEqualTypeOf<string>()
      expectTypeOf((await run('git', [], { lines: true })).stdout).toEqualTypeOf<string[]>()
      expectTypeOf((await run({ node: 'a.js' }, [], { encoding: 'buffer' })).stdout).toEqualTypeOf<Uint8Array>()
      expectTypeOf(runSync('git').stdout).toEqualTypeOf<string>()
      expectTypeOf(runSync('git', [], { lines: true }).stdout).toEqualTypeOf<string[]>()
    })
  })

  it('should give execa subprocess, with its methods typed by the options', () => {
    typeOnly(() => {
      expectTypeOf(run('git').kill).toBeFunction()
      expectTypeOf(run({ node: 'a.js' }, [], { ipc: true }).sendMessage).toBeFunction()
    })
  })
})
