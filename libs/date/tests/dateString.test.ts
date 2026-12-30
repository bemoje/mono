import { afterEach } from 'vitest'
import { dateString } from '../src/dateString'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(dateString.name, () => {
  const testDateString = '2000-01-01'
  const testDate = new Date(2000, 0, 1)
  const testTimestamp = testDate.getTime()

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it('should use time now as argument default', () => {
    vi.useFakeTimers({ now: testDate, toFake: ['Date'] })
    expect(dateString()).toBe(testDateString)
  })
  it('should accept Date argument', () => {
    expect(dateString(testDate)).toBe(testDateString)
  })
  it('should accept string argument', () => {
    expect(dateString(testDateString)).toBe(testDateString)
  })
  it('should accept integer argument', () => {
    expect(dateString(testTimestamp)).toBe(testDateString)
  })
  it('should take 0 as the epoch, not as no date', () => {
    vi.stubEnv('TZ', 'UTC')
    expect(dateString(0)).toBe('1970-01-01')
  })
  it('should take a string without a time as that day, also west of Greenwich', () => {
    vi.stubEnv('TZ', 'America/New_York')
    expect(dateString(testDateString)).toBe(testDateString)
  })
  it.each(['', 'not a date', '2000-02-30', new Date(Number.NaN)])('should throw a RangeError for %o', (date) => {
    expect(() => {
      return dateString(date)
    }).toThrow(RangeError)
  })
})
