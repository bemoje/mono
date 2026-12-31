import type { ChildProcess } from 'node:child_process'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { endChildTreeWhenThisProcessExits } from '../../src/internal/endChildTreeWhenThisProcessExits'
import { expect } from 'vitest'
import { it } from 'vitest'
import { prepareWindowsJobToEndChildTree } from '../../src/internal/prepareWindowsJobToEndChildTree'
import { startWindowsJobHelper } from '../../src/internal/startWindowsJobHelper'
import { vi } from 'vitest'

const { helper, stopFallback } = vi.hoisted(() => {
  return {
    helper: { status: vi.fn(), waitWhileStarting: vi.fn(), add: vi.fn(), end: vi.fn(), release: vi.fn() },
    stopFallback: vi.fn(),
  }
})
vi.mock('../../src/internal/startWindowsJobHelper', () => {
  return {
    startWindowsJobHelper: vi.fn(() => {
      return helper
    }),
  }
})
vi.mock('../../src/internal/endChildTreeWhenThisProcessExits', () => {
  return {
    endChildTreeWhenThisProcessExits: vi.fn(() => {
      return stopFallback
    }),
  }
})

const child = {} as ChildProcess

describe(prepareWindowsJobToEndChildTree.name, () => {
  beforeEach(() => {
    vi.clearAllMocks()
    helper.status.mockReturnValue('ready')
  })
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  it('should start the helper once, and wait for it only for a child that orphans what it starts', () => {
    const options = {}
    expect(
      prepareWindowsJobToEndChildTree(options, { orphansWhatItStarts: false, endsWithThisProcess: true }).options
    ).toBe(options)
    expect(helper.waitWhileStarting).not.toHaveBeenCalled()
    prepareWindowsJobToEndChildTree({}, { orphansWhatItStarts: true, endsWithThisProcess: true })
    expect(helper.waitWhileStarting).toHaveBeenCalledOnce()
    expect(startWindowsJobHelper).toHaveBeenCalledTimes(1)
  })

  it('should add the child to the job, and end or release the job', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1000)
    for (const endsWithThisProcess of [true, false]) {
      helper.add.mockClear()
      const tree = prepareWindowsJobToEndChildTree({}, { orphansWhatItStarts: false, endsWithThisProcess }).follow(
        child,
        7
      )
      expect(helper.add).toHaveBeenCalledWith(7, 1000, endsWithThisProcess)
      tree.end()
      expect(helper.end).toHaveBeenLastCalledWith(7)
      tree.release()
      expect(helper.release).toHaveBeenLastCalledWith(7)
      tree.stopFollowing()
    }
  })

  it('should end the tree by taskkill when this process exits, unless the helper is ready by then', () => {
    prepareWindowsJobToEndChildTree({}, { orphansWhatItStarts: false, endsWithThisProcess: true }).follow(child, 7)
    helper.status.mockReturnValue('starting')
    prepareWindowsJobToEndChildTree({}, { orphansWhatItStarts: false, endsWithThisProcess: false }).follow(
      child,
      7
    )
    expect(endChildTreeWhenThisProcessExits).not.toHaveBeenCalled()
    const tree = prepareWindowsJobToEndChildTree(
      {},
      { orphansWhatItStarts: false, endsWithThisProcess: true }
    ).follow(child, 7)
    expect(endChildTreeWhenThisProcessExits).toHaveBeenCalledWith(child, expect.any(Function))
    const isEndedByJob = vi.mocked(endChildTreeWhenThisProcessExits).mock.calls[0][1]
    expect(isEndedByJob()).toBe(false)
    helper.status.mockReturnValue('ready')
    expect(isEndedByJob()).toBe(true)
    tree.stopFollowing()
    expect(stopFallback).toHaveBeenCalled()
  })
})
