import { mapAsync } from 'es-toolkit/array/mapAsync'
import { expect } from 'vitest'
import { vi } from 'vitest'
import { describe } from 'vitest'
import { it } from 'vitest'
import { untilRejected } from './untilRejected'

describe(untilRejected.name, () => {
  it('should call the callback with its arguments and give what it gives', async () => {
    const wrapped = untilRejected(async (a: number, b: number) => {
      return a + b
    })
    expect(await wrapped(1, 2)).toBe(3)
  })
  it('should start no call once one has rejected, and give the rejected promise', async () => {
    const callback = vi.fn(async (value: number) => {
      if (value === 1) {
        throw new Error('boom')
      }
      return value
    })
    const wrapped = untilRejected(callback)
    const first = wrapped(1)
    await expect(first).rejects.toThrow('boom')
    expect(wrapped(2)).toBe(first)
    expect(callback).toHaveBeenCalledTimes(1)
  })
  it('should give the first rejected promise to the calls after it', async () => {
    const wrapped = untilRejected(async (value: number) => {
      throw new Error(`boom ${value}`)
    })
    const first = wrapped(1)
    void wrapped(2)
    await expect(first).rejects.toThrow('boom 1')
    expect(wrapped(3)).toBe(first)
  })
  it('should start no callback once one rejects, run with a concurrency', async () => {
    const callback = vi.fn(async (value: number) => {
      if (value === 1) {
        throw new Error('boom')
      }
      return value
    })
    await expect(mapAsync([1, 2, 3], untilRejected(callback), { concurrency: 1 })).rejects.toThrow('boom')
    expect(callback).toHaveBeenCalledTimes(1)
  })
  it('should leave no rejection unhandled', async () => {
    const unhandled: unknown[] = []
    const record = (reason: unknown) => {
      unhandled.push(reason)
    }
    process.on('unhandledRejection', record)
    const wrapped = untilRejected(async () => {
      throw new Error('dropped')
    })
    void wrapped()
    await new Promise((resolve) => {
      return setImmediate(resolve)
    })
    process.off('unhandledRejection', record)
    expect(unhandled).toEqual([])
  })
})
