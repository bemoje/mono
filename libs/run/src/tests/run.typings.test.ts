import type { RunOptions } from '../types/RunOptions'
import type { RunResult } from '../types/RunResult'
import type { RunSyncOptions } from '../types/RunSyncOptions'
import type { RunSyncResult } from '../types/RunSyncResult'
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

  it('should name the result of the options as RunResult and RunSyncResult, also for options of a generic', () => {
    typeOnly(async () => {
      const runX = async <O extends RunOptions = {}>(o?: O): Promise<RunResult<O>> => await run('x', [], o)
      const runSyncX = <O extends RunSyncOptions = {}>(o?: O): RunSyncResult<O> => runSync('x', [], o)
      expectTypeOf((await runX()).stdout).toEqualTypeOf<string>()
      expectTypeOf((await runX({ lines: true })).stdout).toEqualTypeOf<string[]>()
      expectTypeOf(runSyncX({ encoding: 'buffer' }).stdout).toEqualTypeOf<Uint8Array>()
      expectTypeOf<RunResult>().toHaveProperty('isCanceled')
      expectTypeOf<RunSyncResult>().toHaveProperty('exitCode')
    })
  })

  it('should type a callback in the options by them', () => {
    typeOnly(() =>
      runSync('git', [], {
        verbose: (line) => {
          expectTypeOf(line).toEqualTypeOf<string>()
        },
      })
    )
  })

  it('should tell onLine the line and its stream', () => {
    typeOnly(() =>
      run('git', [], {
        onLine: (line, stream) => {
          expectTypeOf(line).toEqualTypeOf<string>()
          expectTypeOf(stream).toEqualTypeOf<'stdout' | 'stderr'>()
        },
      })
    )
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
