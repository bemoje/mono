import { afterEach } from 'vitest'
import cp from 'node:child_process'
import { describe } from 'vitest'
import { endChildTreeWhenThisProcessExits } from '../../src/internal/endChildTreeWhenThisProcessExits'
import { expect } from 'vitest'
import { getFullPathOfWindowsTaskkill } from '../../src/internal/getFullPathOfWindowsTaskkill'
import { it } from 'vitest'
import { onExit } from 'signal-exit'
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

const fakeChild = (pid: number, exitCode: number | null = null) => {
  return { pid, exitCode, signalCode: null }
}
const lastExitListener = () => {
  return vi.mocked(onExit).mock.calls.at(-1)![0]
}
const isEndedOtherwise = () => {
  return false
}

describe(endChildTreeWhenThisProcessExits.name, () => {
  afterEach(() => {
    return vi.clearAllMocks()
  })

  it('should listen once for this process to end, also by a signal, while any child is followed', () => {
    const stopOne = endChildTreeWhenThisProcessExits(fakeChild(1) as never, isEndedOtherwise)
    const stopTwo = endChildTreeWhenThisProcessExits(fakeChild(2) as never, isEndedOtherwise)
    expect(onExit).toHaveBeenCalledOnce()
    stopOne()
    expect(stopListening).not.toHaveBeenCalled()
    stopTwo()
    expect(stopListening).toHaveBeenCalledOnce()
  })

  it('should end the trees of the children that run when this process ends, with one taskkill, hidden, waited for', () => {
    const spawnSync = vi.spyOn(cp, 'spawnSync').mockReturnValue({} as never)
    const stops = [
      endChildTreeWhenThisProcessExits(fakeChild(11) as never, isEndedOtherwise),
      endChildTreeWhenThisProcessExits(fakeChild(12, 0) as never, isEndedOtherwise),
      endChildTreeWhenThisProcessExits(fakeChild(13) as never, isEndedOtherwise),
      endChildTreeWhenThisProcessExits(fakeChild(14) as never, () => {
        return true
      }),
    ]
    try {
      lastExitListener()(0, null)
      expect(spawnSync).toHaveBeenCalledExactlyOnceWith(
        getFullPathOfWindowsTaskkill(),
        ['/pid', '11', '/pid', '13', '/T', '/F'],
        { stdio: 'ignore', windowsHide: true }
      )
    } finally {
      stops.forEach((stop) => {
        return stop()
      })
      spawnSync.mockRestore()
    }
  })

  it('should start nothing when no child runs any more', () => {
    const spawnSync = vi.spyOn(cp, 'spawnSync')
    const stop = endChildTreeWhenThisProcessExits(fakeChild(21, 1) as never, isEndedOtherwise)
    lastExitListener()(0, null)
    stop()
    expect(spawnSync).not.toHaveBeenCalled()
    spawnSync.mockRestore()
  })
})
