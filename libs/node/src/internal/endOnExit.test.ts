import { afterEach } from 'vitest'
import cp from 'node:child_process'
import { describe } from 'vitest'
import endOnExit from './endOnExit'
import { expect } from 'vitest'
import getTaskkillFile from './getTaskkillFile'
import { it } from 'vitest'
import { vi } from 'vitest'

const fakeChild = (pid: number, exitCode: number | null = null) => {
  return { pid, exitCode, signalCode: null }
}

describe(endOnExit.name, () => {
  afterEach(() => vi.restoreAllMocks())

  it('should listen once for this process to end, while any child is followed', () => {
    const before = process.listeners('exit')
    const stopOne = endOnExit(fakeChild(1) as never)
    const stopTwo = endOnExit(fakeChild(2) as never)
    expect(process.listeners('exit')).toHaveLength(before.length + 1)
    stopOne()
    expect(process.listeners('exit')).toHaveLength(before.length + 1)
    stopTwo()
    expect(process.listeners('exit')).toEqual(before)
  })

  it('should end the trees of the children that run when this process ends, with one taskkill, hidden, waited for', () => {
    const spawnSync = vi.spyOn(cp, 'spawnSync').mockReturnValue({} as never)
    const before = process.listeners('exit')
    const stops = [
      endOnExit(fakeChild(11) as never),
      endOnExit(fakeChild(12, 0) as never),
      endOnExit(fakeChild(13) as never),
    ]
    const endAll = process.listeners('exit').find((listener) => !before.includes(listener))!
    try {
      endAll(0)
      expect(spawnSync).toHaveBeenCalledExactlyOnceWith(
        getTaskkillFile(),
        ['/pid', '11', '/pid', '13', '/T', '/F'],
        {
          stdio: 'ignore',
          windowsHide: true,
        }
      )
    } finally {
      stops.forEach((stop) => stop())
    }
  })

  it('should start nothing when no child runs any more', () => {
    const spawnSync = vi.spyOn(cp, 'spawnSync')
    const before = process.listeners('exit')
    const stop = endOnExit(fakeChild(21, 1) as never)
    const endAll = process.listeners('exit').find((listener) => !before.includes(listener))!
    endAll(0)
    stop()
    expect(spawnSync).not.toHaveBeenCalled()
  })
})
