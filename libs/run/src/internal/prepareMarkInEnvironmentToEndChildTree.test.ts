import type { ChildProcess } from 'node:child_process'
import { EventEmitter } from 'node:events'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import endEveryProcessWhoseEnvironmentHoldsVariable from './endEveryProcessWhoseEnvironmentHoldsVariable'
import { expect } from 'vitest'
import { it } from 'vitest'
import { onExit } from 'signal-exit'
import os from 'node:os'
import path from 'node:path'
import prepareMarkInEnvironmentToEndChildTree from './prepareMarkInEnvironmentToEndChildTree'
import { vi } from 'vitest'

const { stopListening } = vi.hoisted(() => {
  return { stopListening: vi.fn() }
})
vi.mock('signal-exit', () => {
  return { onExit: vi.fn(() => stopListening) }
})
vi.mock('./endEveryProcessWhoseEnvironmentHoldsVariable', () => {
  return { default: vi.fn() }
})

const procFolder = os.tmpdir()
const markOf = (env: Record<string, string | undefined> = {}) =>
  Object.keys(env).find((name) => /^BEMOJE_RUN_TREE_[\da-f]{16}$/.test(name) && !(name in process.env))!
const fakeChild = () =>
  Object.assign(new EventEmitter(), {
    exitCode: null as number | null,
    signalCode: null,
  }) as unknown as ChildProcess & {
    exitCode: number | null
  }

describe(prepareMarkInEnvironmentToEndChildTree.name, () => {
  afterEach(() => {
    vi.clearAllMocks()
    vi.unstubAllEnvs()
  })

  it('should prepare nothing where there is no /proc', () => {
    expect(prepareMarkInEnvironmentToEndChildTree({}, true, path.join(procFolder, 'no-proc-here'))).toBeUndefined()
  })

  it('should give the child a mark of its own, besides its env', () => {
    const first = prepareMarkInEnvironmentToEndChildTree({ env: { A: 'a' } }, true, procFolder)!.options
    const second = prepareMarkInEnvironmentToEndChildTree({}, true, procFolder)!.options
    expect(first.env).toEqual({ A: 'a', [markOf(first.env)]: '1' })
    expect(markOf(second.env)).not.toBe(markOf(first.env))
  })

  it('should keep the marks of this process with extendEnv: false, and only those', () => {
    vi.stubEnv('BEMOJE_RUN_TREE_0123456789abcdef', '1')
    vi.stubEnv('OTHER', '1')
    const marks = Object.keys(process.env).filter((name) => name.startsWith('BEMOJE_RUN_TREE_'))
    const { env } = prepareMarkInEnvironmentToEndChildTree({ extendEnv: false }, true, procFolder)!.options
    expect(Object.keys(env!)).toEqual([...marks, markOf(env)])
    expect(marks).toContain('BEMOJE_RUN_TREE_0123456789abcdef')
  })

  it('should end the tree once the child is gone', () => {
    const prepared = prepareMarkInEnvironmentToEndChildTree({}, false, procFolder)!
    const mark = markOf(prepared.options.env)
    const child = fakeChild()
    const tree = prepared.follow(child)
    tree.end()
    expect(endEveryProcessWhoseEnvironmentHoldsVariable).not.toHaveBeenCalled()
    child.exitCode = 1
    child.emit('exit')
    expect(endEveryProcessWhoseEnvironmentHoldsVariable).toHaveBeenCalledExactlyOnceWith(mark, procFolder)
    tree.end()
    expect(endEveryProcessWhoseEnvironmentHoldsVariable).toHaveBeenCalledTimes(2)
    tree.release()
    tree.stopFollowing()
    expect(onExit).not.toHaveBeenCalled()
  })

  it('should end the tree when this process exits while it is followed, if it ends with this process', () => {
    const prepared = prepareMarkInEnvironmentToEndChildTree({}, true, procFolder)!
    const tree = prepared.follow(fakeChild())
    vi.mocked(onExit).mock.calls[0][0](0, null)
    expect(endEveryProcessWhoseEnvironmentHoldsVariable).toHaveBeenCalledWith(
      markOf(prepared.options.env),
      procFolder
    )
    tree.stopFollowing()
    expect(stopListening).toHaveBeenCalledOnce()
  })
})
