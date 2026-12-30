import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { monthNameDaRelative } from '../src/monthNameDaRelative'
import { vi } from 'vitest'

describe(monthNameDaRelative.name, () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it('should count from the local month, also while UTC is in the one before', () => {
    vi.stubEnv('TZ', 'Europe/Copenhagen')
    vi.useFakeTimers({ now: new Date('2026-01-31T23:30:00Z'), toFake: ['Date'] })

    expect(monthNameDaRelative(0)).toBe('Februar')
    expect(monthNameDaRelative(1)).toBe('Marts')
    expect(monthNameDaRelative(-1)).toBe('Januar')
  })
})
