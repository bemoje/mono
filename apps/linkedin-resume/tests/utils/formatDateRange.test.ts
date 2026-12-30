import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { formatDateRange } from '../../src/utils/formatDateRange'
import { it } from 'vitest'
import { vi } from 'vitest'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe(formatDateRange.name, () => {
  it.each(['America/New_York', 'Pacific/Kiritimati', 'UTC'])('should show the month it is given in %s', (zone) => {
    vi.stubEnv('TZ', zone)
    expect(formatDateRange('2022-09', '2023-01-01')).toBe('Sep 2022 - Jan 2023')
  })

  it('should show a date that is no year and month as it is', () => {
    expect(formatDateRange('Summer 2022', 'Summer 2022')).toBe('Summer 2022')
  })
})
