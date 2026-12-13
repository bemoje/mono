import { describe } from 'vitest'
import { expect } from 'vitest'
import { formatDuration } from './formatDuration'
import { it } from 'vitest'

describe(formatDuration.name, () => {
  it('should give a duration under a second in milliseconds', () => {
    expect(formatDuration(0)).toBe('0 ms')
    expect(formatDuration(999)).toBe('999 ms')
  })

  it('should give a duration from a second on in seconds, to a tenth', () => {
    expect(formatDuration(1000)).toBe('1 s')
    expect(formatDuration(1550)).toBe('1.6 s')
    expect(formatDuration(30_000)).toBe('30 s')
  })
})
