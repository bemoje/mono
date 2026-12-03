import type { Writable } from 'node:stream'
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
      expectTypeOf((await run('git', [], { lines: true, ctrlC: 'both' })).stdout).toEqualTypeOf<string[]>()
      expectTypeOf((await run({ node: 'code' }, [], { encoding: 'buffer' })).stdout).toEqualTypeOf<Uint8Array>()
      expectTypeOf(runSync('git').stdout).toEqualTypeOf<string>()
      expectTypeOf(runSync('git', [], { lines: true, ctrlC: 'child' }).stdout).toEqualTypeOf<string[]>()
    })
  })

  it('should give execa subprocess, with no stdin unless the caller says what the child reads', () => {
    typeOnly(() => {
      expectTypeOf(run('git').stdin).toEqualTypeOf<null>()
      expectTypeOf(run('git', [], { stdin: 'pipe' }).stdin).toEqualTypeOf<Writable>()
      expectTypeOf(run('git').kill).toBeFunction()
      expectTypeOf(run({ node: 'code' }, [], { ipc: true }).sendMessage).toBeFunction()
    })
  })
})
