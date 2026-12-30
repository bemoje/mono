import { expect } from 'vitest'
import { describe } from 'vitest'
import { it } from 'vitest'
import { stopContext } from '../../src/internal/stopContext'

describe(stopContext.name, () => {
  it('should not be stopped before stop is called', () => {
    const { isStopped } = stopContext()
    expect(isStopped()).toBe(false)
  })
  it('should be stopped once stop is called', () => {
    const { ctx, isStopped } = stopContext()
    ctx.stop()
    expect(isStopped()).toBe(true)
    ctx.stop()
    expect(isStopped()).toBe(true)
  })
  it('should give each call a context of its own', () => {
    const first = stopContext()
    const second = stopContext()
    first.ctx.stop()
    expect(first.isStopped()).toBe(true)
    expect(second.isStopped()).toBe(false)
  })
})
