import type { ChildProcess } from 'node:child_process'
import { EventEmitter } from 'node:events'
import type { Options } from 'execa'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import platform from './platform'
import prepareMarkInEnvironmentToEndChildTree from './prepareMarkInEnvironmentToEndChildTree'
import prepareToEndChildTree from './prepareToEndChildTree'
import prepareWindowsJobToEndChildTree from './prepareWindowsJobToEndChildTree'
import { vi } from 'vitest'

const { tree, way } = vi.hoisted(() => {
  const tree = { end: vi.fn(), release: vi.fn(), stopFollowing: vi.fn() }
  return { tree, way: { options: { env: { MARK: '1' } }, follow: vi.fn(() => tree) } }
})
vi.mock('./prepareWindowsJobToEndChildTree', () => {
  return { default: vi.fn(() => way) }
})
vi.mock('./prepareMarkInEnvironmentToEndChildTree', () => {
  return { default: vi.fn(() => way) }
})

/** Prepares, starts a fake child of pid 7, and gives what closes it. */
const follow = (options: Options) => {
  const { followChild } = prepareToEndChildTree(options, false)
  const child = Object.assign(new EventEmitter(), {
    pid: 7 as number | undefined,
    killed: false,
    exitCode: null as number | null,
    signalCode: null as string | null,
    stdout: null as { readableEnded: boolean } | null,
    stderr: null as { readableEnded: boolean } | null,
  })
  followChild(child as unknown as ChildProcess)
  const settle = () => child.emit('close')
  return { child, settle }
}

describe(prepareToEndChildTree.name, () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('should prepare by a job on Windows and by a mark elsewhere, ending with this process unless detached or cleanup is off', () => {
    const options = { timeout: 5 }
    expect(prepareToEndChildTree(options, true).options).toBe(way.options)
    expect(prepareWindowsJobToEndChildTree).toHaveBeenCalledWith(options, true, true)
    vi.mocked(platform.isWindows).mockReturnValue(false)
    for (const [given, endsWithThisProcess] of [
      [{}, true],
      [{ detached: true }, false],
      [{ cleanup: false }, false],
    ] as const) {
      expect(prepareToEndChildTree(given, false).options).toBe(way.options)
      expect(prepareMarkInEnvironmentToEndChildTree).toHaveBeenLastCalledWith(given, endsWithThisProcess)
    }
  })

  it('should prepare nothing for killDescendants: false, nor where there is no way', () => {
    const options = { killDescendants: false }
    expect(prepareToEndChildTree(options, false).options).toBe(options)
    expect(prepareWindowsJobToEndChildTree).not.toHaveBeenCalled()
    vi.mocked(platform.isWindows).mockReturnValue(false)
    vi.mocked(prepareMarkInEnvironmentToEndChildTree).mockReturnValueOnce(undefined)
    const { child } = follow({})
    expect(way.follow).not.toHaveBeenCalled()
    expect(child.listenerCount('close')).toBe(0)
  })

  it('should follow nothing of a child that did not start', () => {
    const { followChild } = prepareToEndChildTree({ timeout: 100 }, false)
    const child = Object.assign(new EventEmitter(), { pid: undefined })
    followChild(child as unknown as ChildProcess)
    expect(way.follow).not.toHaveBeenCalled()
    expect(child.listenerCount('close')).toBe(0)
  })

  it('should release the tree when the run settles, and stop following it', () => {
    const { child, settle } = follow({})
    expect(way.follow).toHaveBeenCalledWith(child, 7)
    child.emit('exit')
    settle()
    expect(tree.end).not.toHaveBeenCalled()
    expect(tree.release).toHaveBeenCalledOnce()
    expect(tree.stopFollowing).toHaveBeenCalledOnce()
  })

  it('should end the tree when execa ended the child, also by its process group, and then not release it', () => {
    const killed = follow({})
    killed.child.killed = true
    killed.child.emit('exit')
    const signaled = follow({})
    signaled.child.signalCode = 'SIGTERM'
    signaled.child.emit('exit')
    expect(tree.end).toHaveBeenCalledTimes(2)
    killed.settle()
    signaled.settle()
    expect(tree.release).not.toHaveBeenCalled()
    expect(tree.stopFollowing).toHaveBeenCalledTimes(2)
  })

  it('should end the tree on cancel and on timeout, until the run settled', () => {
    vi.useFakeTimers()
    const controller = new AbortController()
    follow({ cancelSignal: controller.signal })
    controller.abort()
    const timedOut = follow({ timeout: 100 })
    vi.advanceTimersByTime(100)
    expect(tree.end).toHaveBeenCalledTimes(2)
    const otherController = new AbortController()
    const settled = follow({ cancelSignal: otherController.signal, timeout: 100 })
    settled.settle()
    otherController.abort()
    vi.advanceTimersByTime(100)
    timedOut.settle()
    expect(tree.end).toHaveBeenCalledTimes(2)
  })

  it('should end the tree on cancel after the child exited while its output is held, not once the subprocess settled', () => {
    const controller = new AbortController()
    const settled = follow({ cancelSignal: controller.signal })
    Object.assign(settled.child, { exitCode: 0, stdout: { readableEnded: true } })
    const held = follow({ cancelSignal: controller.signal })
    Object.assign(held.child, { exitCode: 0, stdout: { readableEnded: true }, stderr: { readableEnded: false } })
    const signaled = follow({ cancelSignal: controller.signal })
    Object.assign(signaled.child, { signalCode: 'SIGTERM', stdout: { readableEnded: false } })
    controller.abort()
    expect(tree.end).toHaveBeenCalledTimes(2)
  })

  it('should leave a cancel that the child handles itself (gracefulCancel) to the child', () => {
    const controller = new AbortController()
    const { child } = follow({ cancelSignal: controller.signal, gracefulCancel: true })
    controller.abort()
    expect(tree.end).not.toHaveBeenCalled()
    child.killed = true
    child.emit('exit')
    expect(tree.end).toHaveBeenCalledOnce()
  })
})
