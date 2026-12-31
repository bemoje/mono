import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { toTimeoutMs } from '../../src/internal/toTimeoutMs'

describe(toTimeoutMs.name, () => {
  it('should read a text that is wholly a time', () => {
    const times: [string, number][] = [
      ['1 day', 86_400_000],
      ['2 weeks 4 days', 1_555_200_000],
      ['1 day, 5 hours', 104_400_000],
      ['1 hour and 30 minutes', 5_400_000],
      ['1 day, 1 hour, and 1 minute', 90_060_000],
      ['2h 30m', 9_000_000],
      [' 1H30M ', 5_400_000],
      ['1.5 hours', 5_400_000],
      ['10 seconds 100 milliseconds 100 microseconds 100 nanoseconds', 10_100.1001],
      ['1s 1ms 1\u03bcs 1ns', 1001.001001],
      ['1w 1d 1h 1m 1s', 694_861_000],
      ['5 min', 300_000],
      ['2 mins 3 secs', 123_000],
      ['1 sec 2 msec 3 msecs', 1005],
      ['1 hr 2 min', 3_720_000],
      ['2 hrs', 7_200_000],
      ['1 wk', 604_800_000],
      ['2 wks', 1_209_600_000],
    ]
    for (const [text, timeoutMs] of times) {
      expect(toTimeoutMs(text), text).toBeCloseTo(timeoutMs, 6)
    }
  })

  it('should throw for a text that is a time only in part', () => {
    const texts = [
      '5 min foo',
      'foo 5 min',
      '5 foo min',
      '5 min and foo',
      '5 min and',
      'and 5 min',
      '5 min 6',
      '3 x 5 min',
      '5 m s',
      '1 h & 30 m',
      '5 meters',
      '5 mths',
      '.5 s',
      '+5 min',
      '5 min -3 s',
      '5 min.',
      '1 s 5 \u00b5s',
    ]
    for (const text of texts) {
      expect(() => {
        return toTimeoutMs(text)
      }, text).toThrow(RangeError)
    }
  })
})
