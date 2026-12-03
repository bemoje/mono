import type { ChildProcess } from 'node:child_process'
import { EventEmitter } from 'node:events'
import type { Options } from 'execa'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import endChildTreeWhenThisProcessExits from './endChildTreeWhenThisProcessExits'
import { expect } from 'vitest'
import { it } from 'vitest'
import platform from './platform'
import prepareToEndChildTreeOnWindows from './prepareToEndChildTreeOnWindows'
import startWindowsJobHelper from './startWindowsJobHelper'
import { vi } from 'vitest'

const { helper, stopFallback } = vi.hoisted(() => {
  return {
    helper: { status: vi.fn(), waitWhileStarting: vi.fn(), add: vi.fn(), end: vi.fn(), release: vi.fn() },
    stopFallback: vi.fn(),
  }
})
vi.mock('./startWindowsJobHelper', () => {
  return { default: vi.fn(() => helper) }
})
vi.mock('./endChildTreeWhenThisProcessExits', () => {
  return { default: vi.fn(() => stopFallback) }
})

/** Prepares, starts a fake child of pid 7, and gives what closes it. */
const follow = (options: Options, orphansWhatItStarts = false) => {
  const followChild = prepareToEndChildTreeOnWindows(options, orphansWhatItStarts)
  const child = Object.assign(new EventEmitter(), { pid: 7 as number | undefined, killed: false })
  followChild(child as unknown as ChildProcess)
  const settle = () => child.emit('close')
  return { child, settle }
}

describe(prepareToEndChildTreeOnWindows.name, () => {
  beforeEach(() => {
    vi.clearAllMocks()
    helper.status.mockReturnValue('ready')
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('should do nothing elsewhere or for killDescendants: false, and start the helper once on Windows', () => {
    prepareToEndChildTreeOnWindows({ killDescendants: false }, true)(undefined as never)
    vi.mocked(platform.isWindows).mockReturnValue(false)
    prepareToEndChildTreeOnWindows({}, true)(undefined as never)
    expect(startWindowsJobHelper).not.toHaveBeenCalled()
    vi.mocked(platform.isWindows).mockReturnValue(true)
    prepareToEndChildTreeOnWindows({}, false)
    prepareToEndChildTreeOnWindows({}, false)
    expect(startWindowsJobHelper).toHaveBeenCalledTimes(1)
  })

  it('should wait for the helper only for a child that orphans what it starts', () => {
    follow({})
    expect(helper.waitWhileStarting).not.toHaveBeenCalled()
    follow({}, true)
    expect(helper.waitWhileStarting).toHaveBeenCalledOnce()
  })

  it('should add the child, ending with this process unless detached or cleanup is off, and release it', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1000)
    for (const [options, endsWithThisProcess] of [
      [{}, true],
      [{ detached: true }, false],
      [{ cleanup: false }, false],
    ] as const) {
      helper.add.mockClear()
      helper.release.mockClear()
      const { settle } = follow(options)
      expect(helper.add).toHaveBeenCalledWith(7, 1000, endsWithThisProcess)
      settle()
      expect(helper.release).toHaveBeenCalledWith(7)
    }
    expect(helper.end).not.toHaveBeenCalled()
  })

  it('should follow nothing of a child that did not start', () => {
    const followChild = prepareToEndChildTreeOnWindows({ timeout: 100 }, false)
    const child = Object.assign(new EventEmitter(), { pid: undefined })
    followChild(child as unknown as ChildProcess)
    expect(helper.add).not.toHaveBeenCalled()
    expect(child.listenerCount('close')).toBe(0)
  })

  it('should end the job when execa ended the child, not when it exited by itself', async () => {
    const exited = follow({})
    exited.child.emit('exit')
    expect(helper.end).not.toHaveBeenCalled()
    const killed = follow({})
    killed.child.killed = true
    killed.child.emit('exit')
    expect(helper.end).toHaveBeenCalledWith(7)
    killed.settle()
    expect(helper.release).not.toHaveBeenCalled()
  })

  it('should end the job on cancel and on timeout, until the run settled', async () => {
    vi.useFakeTimers()
    const controller = new AbortController()
    follow({ cancelSignal: controller.signal })
    controller.abort()
    const timedOut = follow({ timeout: 100 })
    vi.advanceTimersByTime(100)
    expect(helper.end).toHaveBeenCalledTimes(2)
    const otherController = new AbortController()
    const settled = follow({ cancelSignal: otherController.signal, timeout: 100 })
    settled.settle()
    otherController.abort()
    vi.advanceTimersByTime(100)
    timedOut.settle()
    expect(helper.end).toHaveBeenCalledTimes(2)
  })

  it('should leave a cancel that the child handles itself (gracefulCancel) to the child', () => {
    const controller = new AbortController()
    const { child } = follow({ cancelSignal: controller.signal, gracefulCancel: true })
    controller.abort()
    expect(helper.end).not.toHaveBeenCalled()
    child.killed = true
    child.emit('exit')
    expect(helper.end).toHaveBeenCalledWith(7)
  })

  it('should end the tree by taskkill when this process exits, unless the helper is ready by then', async () => {
    follow({})
    helper.status.mockReturnValue('starting')
    follow({ detached: true })
    expect(endChildTreeWhenThisProcessExits).not.toHaveBeenCalled()
    const { child, settle } = follow({})
    expect(endChildTreeWhenThisProcessExits).toHaveBeenCalledWith(child, expect.any(Function))
    const isEndedByJob = vi.mocked(endChildTreeWhenThisProcessExits).mock.calls[0][1]
    expect(isEndedByJob()).toBe(false)
    helper.status.mockReturnValue('ready')
    expect(isEndedByJob()).toBe(true)
    settle()
    expect(stopFallback).toHaveBeenCalled()
  })
})
