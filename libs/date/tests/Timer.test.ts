import { Timer } from '../src/Timer'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

const NOW = 1_000_000

describe(Timer.name, () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('should return the elapsed time as a string in milliseconds', () => {
    expect(Timer(NOW)(NOW + 500)).toMatch(/500ms/)
  })

  it('should return the elapsed time as a string in seconds', () => {
    expect(Timer(NOW)(NOW + 2000)).toMatch(/2s/)
  })

  it('should default to current time if no startTime is provided', () => {
    const timer = Timer()
    expect(timer(NOW + 500)).toMatch(/500ms/)
  })

  it('should return 0 ms if endTime equals startTime', () => {
    expect(Timer(NOW)(NOW)).toBe('0ms')
  })

  it('should return the elapsed time using the current time as default endTime', () => {
    const timer = Timer(NOW)
    vi.setSystemTime(NOW + 500)
    expect(timer()).toMatch(/500ms/)
  })
})
