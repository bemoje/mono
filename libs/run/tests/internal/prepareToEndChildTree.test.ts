import type { ChildProcess } from 'node:child_process'
import { EventEmitter } from 'node:events'
import type { Options } from 'execa'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { platform } from '../../src/internal/platform'
import { prepareMarkInEnvironmentToEndChildTree } from '../../src/internal/prepareMarkInEnvironmentToEndChildTree'
import { prepareToEndChildTree } from '../../src/internal/prepareToEndChildTree'
import { prepareWindowsJobToEndChildTree } from '../../src/internal/prepareWindowsJobToEndChildTree'
import { vi } from 'vitest'

const { tree, way } = vi.hoisted(() => {
  const tree = { end: vi.fn(), release: vi.fn(), stopFollowing: vi.fn() }
  return {
    tree,
    way: {
      options: { env: { MARK: '1' } },
      follow: vi.fn(() => {
        return tree
      }),
    },
  }
})
vi.mock('../../src/internal/prepareWindowsJobToEndChildTree', () => {
  return {
    prepareWindowsJobToEndChildTree: vi.fn(() => {
      return way
    }),
  }
})
vi.mock('../../src/internal/prepareMarkInEnvironmentToEndChildTree', () => {
  return {
    prepareMarkInEnvironmentToEndChildTree: vi.fn(() => {
      return way
    }),
  }
})

/** Prepares, starts a fake child of pid 7, and gives what ends and closes it. */
const follow = (options: Options) => {
  const { followChild } = prepareToEndChildTree(options, { orphansWhatItStarts: false })
  const child = Object.assign(new EventEmitter(), {
    pid: 7 as number | undefined,
    exitCode: null as number | null,
    signalCode: null as string | null,
    stdout: null as { readableEnded: boolean } | null,
    stderr: null as { readableEnded: boolean } | null,
  })
  const kill = vi.fn((..._args: unknown[]) => {
    return true
  })
  const subprocess = { nodeChildProcess: child as unknown as ChildProcess, kill }
  followChild(subprocess as unknown as Parameters<typeof followChild>[0])
  const exit = (exitCode: number | null, signalCode: string | null = null) => {
    Object.assign(child, { exitCode, signalCode })
    child.emit('exit')
  }
  const settle = () => {
    return child.emit('close')
  }
  return { child, subprocess, kill, exit, settle }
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
    expect(prepareToEndChildTree(options, { orphansWhatItStarts: true }).options).toBe(way.options)
    expect(prepareWindowsJobToEndChildTree).toHaveBeenCalledWith(options, {
      orphansWhatItStarts: true,
      endsWithThisProcess: true,
    })
    vi.mocked(platform.isWindows).mockReturnValue(false)
    for (const [given, endsWithThisProcess] of [
      [{}, true],
      [{ detached: true }, false],
      [{ cleanup: false }, false],
    ] as const) {
      expect(prepareToEndChildTree(given, { orphansWhatItStarts: false }).options).toBe(way.options)
      expect(prepareMarkInEnvironmentToEndChildTree).toHaveBeenLastCalledWith(given, { endsWithThisProcess })
    }
  })

  it('should prepare nothing for killDescendants: false, nor where there is no way', () => {
    const options = { killDescendants: false }
    expect(prepareToEndChildTree(options, { orphansWhatItStarts: false }).options).toBe(options)
    expect(prepareWindowsJobToEndChildTree).not.toHaveBeenCalled()
    vi.mocked(platform.isWindows).mockReturnValue(false)
    vi.mocked(prepareMarkInEnvironmentToEndChildTree).mockReturnValueOnce(undefined)
    const { child } = follow({})
    expect(way.follow).not.toHaveBeenCalled()
    expect(child.listenerCount('close')).toBe(0)
  })

  it('should follow nothing of a child that did not start', () => {
    const { followChild } = prepareToEndChildTree({ timeout: 100 }, { orphansWhatItStarts: false })
    const child = Object.assign(new EventEmitter(), { pid: undefined })
    followChild({ nodeChildProcess: child } as unknown as Parameters<typeof followChild>[0])
    expect(way.follow).not.toHaveBeenCalled()
    expect(child.listenerCount('close')).toBe(0)
  })

  it('should release the tree when the run settles, and stop following it', () => {
    const { child, exit, settle } = follow({})
    expect(way.follow).toHaveBeenCalledWith(child, 7)
    exit(0)
    settle()
    expect(tree.end).not.toHaveBeenCalled()
    expect(tree.release).toHaveBeenCalledOnce()
    expect(tree.stopFollowing).toHaveBeenCalledOnce()
  })

  it('should end the tree when a signal ended the child, also one sent to its process group, and then not release it', () => {
    const signaled = follow({})
    signaled.exit(null, 'SIGTERM')
    expect(tree.end).toHaveBeenCalledOnce()
    signaled.settle()
    expect(tree.release).not.toHaveBeenCalled()
    expect(tree.stopFollowing).toHaveBeenCalledOnce()
  })

  it('should end the tree once the child is gone when the caller kills it, also when it answers by exiting with a code', () => {
    const answered = follow({})
    expect(answered.subprocess.kill('SIGTERM')).toBe(true)
    expect(answered.kill).toHaveBeenCalledWith('SIGTERM')
    expect(tree.end).not.toHaveBeenCalled()
    answered.exit(0)
    expect(tree.end).toHaveBeenCalledOnce()
    // After it exited, while its output is held: at once
    const exited = follow({})
    Object.assign(exited.child, { exitCode: 0, stdout: { readableEnded: false } })
    exited.subprocess.kill()
    expect(tree.end).toHaveBeenCalledTimes(2)
    // Not for a signal 0, which only asks whether it runs
    const probed = follow({})
    probed.subprocess.kill(0)
    probed.exit(0)
    probed.settle()
    expect(tree.end).toHaveBeenCalledTimes(2)
    expect(tree.release).toHaveBeenCalledOnce()
  })

  it('should end the tree on cancel and on timeout once the child is gone, once, until the run settled', () => {
    vi.useFakeTimers()
    const controller = new AbortController()
    const canceled = follow({ cancelSignal: controller.signal, timeout: 100 })
    controller.abort()
    const timedOut = follow({ timeout: 100 })
    vi.advanceTimersByTime(100)
    canceled.subprocess.kill()
    expect(tree.end).not.toHaveBeenCalled()
    canceled.exit(null, 'SIGTERM')
    timedOut.exit(0)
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
    const { exit } = follow({ cancelSignal: controller.signal, gracefulCancel: true })
    controller.abort()
    exit(0)
    expect(tree.end).not.toHaveBeenCalled()
    const forced = follow({ cancelSignal: controller.signal, gracefulCancel: true })
    forced.exit(null, 'SIGKILL')
    expect(tree.end).toHaveBeenCalledOnce()
  })
})
