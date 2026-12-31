import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { endEveryProcessWhoseEnvironmentHoldsVariable } from '../../src/internal/endEveryProcessWhoseEnvironmentHoldsVariable'
import { expect } from 'vitest'
import { it } from 'vitest'
import { onExit } from 'signal-exit'
import os from 'node:os'
import path from 'node:path'
import { prepareMarkInEnvironmentToEndChildTree } from '../../src/internal/prepareMarkInEnvironmentToEndChildTree'
import { vi } from 'vitest'

const { stopListening } = vi.hoisted(() => {
  return { stopListening: vi.fn() }
})
vi.mock('signal-exit', () => {
  return {
    onExit: vi.fn(() => {
      return stopListening
    }),
  }
})
vi.mock('../../src/internal/endEveryProcessWhoseEnvironmentHoldsVariable', () => {
  return { endEveryProcessWhoseEnvironmentHoldsVariable: vi.fn() }
})

const procDirectory = os.tmpdir()
const markOf = (env: Record<string, string | undefined> = {}) => {
  return Object.keys(env).find((name) => {
    return /^BEMOJE_RUN_TREE_[\da-f]{16}$/.test(name) && !(name in process.env)
  })!
}

describe(prepareMarkInEnvironmentToEndChildTree.name, () => {
  afterEach(() => {
    vi.clearAllMocks()
    vi.unstubAllEnvs()
  })

  it('should prepare nothing where there is no /proc', () => {
    expect(
      prepareMarkInEnvironmentToEndChildTree(
        {},
        {
          endsWithThisProcess: true,
          procDirectory: path.join(procDirectory, 'no-proc-here'),
        }
      )
    ).toBeUndefined()
  })

  it('should give the child a mark of its own, besides its env', () => {
    const first = prepareMarkInEnvironmentToEndChildTree(
      { env: { A: 'a' } },
      { endsWithThisProcess: true, procDirectory }
    )!.options
    const second = prepareMarkInEnvironmentToEndChildTree(
      {},
      { endsWithThisProcess: true, procDirectory }
    )!.options
    expect(first.env).toEqual({ A: 'a', [markOf(first.env)]: '1' })
    expect(markOf(second.env)).not.toBe(markOf(first.env))
  })

  it('should keep the marks of this process with extendEnv: false, and only those', () => {
    vi.stubEnv('BEMOJE_RUN_TREE_0123456789abcdef', '1')
    vi.stubEnv('OTHER', '1')
    const marks = Object.keys(process.env).filter((name) => {
      return name.startsWith('BEMOJE_RUN_TREE_')
    })
    const { env } = prepareMarkInEnvironmentToEndChildTree(
      { extendEnv: false },
      { endsWithThisProcess: true, procDirectory }
    )!.options
    expect(Object.keys(env!)).toEqual([...marks, markOf(env)])
    expect(marks).toContain('BEMOJE_RUN_TREE_0123456789abcdef')
  })

  it('should end the tree when told: when is prepareToEndChildTree to say', () => {
    const prepared = prepareMarkInEnvironmentToEndChildTree({}, { endsWithThisProcess: false, procDirectory })!
    const tree = prepared.follow()
    tree.end()
    expect(endEveryProcessWhoseEnvironmentHoldsVariable).toHaveBeenCalledExactlyOnceWith(
      markOf(prepared.options.env),
      procDirectory
    )
    tree.release()
    tree.stopFollowing()
    expect(onExit).not.toHaveBeenCalled()
  })

  it('should end the tree when this process exits while it is followed, if it ends with this process', () => {
    const prepared = prepareMarkInEnvironmentToEndChildTree({}, { endsWithThisProcess: true, procDirectory })!
    const tree = prepared.follow()
    vi.mocked(onExit).mock.calls[0][0](0, null)
    expect(endEveryProcessWhoseEnvironmentHoldsVariable).toHaveBeenCalledWith(
      markOf(prepared.options.env),
      procDirectory
    )
    tree.stopFollowing()
    expect(stopListening).toHaveBeenCalledOnce()
  })
})
