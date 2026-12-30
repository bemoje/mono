import type { ChildProcess } from 'node:child_process'
import { EventEmitter } from 'node:events'
import { callOnceChildHasClosedOrDidNotStart } from '../../src/internal/callOnceChildHasClosedOrDidNotStart'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

const fakeChild = (pid: number | undefined) => {
  return Object.assign(new EventEmitter(), { pid }) as unknown as ChildProcess
}

describe(callOnceChildHasClosedOrDidNotStart.name, () => {
  it('should call back when a started child has closed, once', () => {
    const callback = vi.fn()
    const child = fakeChild(7)
    callOnceChildHasClosedOrDidNotStart(child, callback)
    expect(callback).not.toHaveBeenCalled()
    child.emit('close')
    child.emit('close')
    expect(callback).toHaveBeenCalledOnce()
  })

  it('should call back at once for a child that did not start', () => {
    const callback = vi.fn()
    callOnceChildHasClosedOrDidNotStart(fakeChild(undefined), callback)
    expect(callback).toHaveBeenCalledOnce()
  })
})
