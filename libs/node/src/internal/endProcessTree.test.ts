import { EventEmitter } from 'node:events'
import { afterEach } from 'vitest'
import cp from 'node:child_process'
import { describe } from 'vitest'
import endProcessTree from './endProcessTree'
import { expect } from 'vitest'
import getTaskkillFile from './getTaskkillFile'
import { it } from 'vitest'
import { vi } from 'vitest'

const fakeChild = (state: { pid?: number; exitCode?: number | null; signalCode?: string | null } = {}) =>
  Object.assign(new EventEmitter(), {
    pid: 'pid' in state ? state.pid : 1234,
    exitCode: state.exitCode ?? null,
    signalCode: state.signalCode ?? null,
    kill: vi.fn(),
  })

describe(endProcessTree.name, () => {
  afterEach(() => vi.restoreAllMocks())

  it('should end the tree with taskkill, hidden', () => {
    const taskkill = new EventEmitter()
    const spawn = vi.spyOn(cp, 'spawn').mockReturnValue(taskkill as never)
    const child = fakeChild()
    endProcessTree(child as never)
    expect(spawn).toHaveBeenCalledWith(getTaskkillFile(), ['/pid', '1234', '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    })
    taskkill.emit('exit', 0)
    expect(child.kill).not.toHaveBeenCalled()
  })

  it('should end the child itself when taskkill fails or cannot be started', () => {
    for (const event of [
      ['exit', 128],
      ['error', new Error('ENOENT')],
    ] as const) {
      const taskkill = new EventEmitter()
      vi.spyOn(cp, 'spawn').mockReturnValue(taskkill as never)
      const child = fakeChild()
      endProcessTree(child as never)
      taskkill.emit(event[0], event[1])
      expect(child.kill).toHaveBeenCalledWith()
    }
  })

  it('should end nothing of a child that did not start, or has ended', () => {
    const spawn = vi.spyOn(cp, 'spawn')
    for (const child of [
      fakeChild({ pid: undefined }),
      fakeChild({ exitCode: 0 }),
      fakeChild({ signalCode: 'SIGTERM' }),
    ]) {
      endProcessTree(child as never)
    }
    expect(spawn).not.toHaveBeenCalled()
  })
})
