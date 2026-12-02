import { describe } from 'vitest'
import { expect } from 'vitest'
import { getTestCoverageWords } from './test_coverage'
import { it } from 'vitest'

describe(getTestCoverageWords.name, () => {
  it('should give the mode and the defaults of a run with coverage, when no words are given', () => {
    expect(getTestCoverageWords('--run', [])).toEqual([
      '--run',
      '--coverage',
      '--reporter=dot',
      '--silent=passed-only',
    ])
    expect(getTestCoverageWords('--watch', [])[0]).toBe('--watch')
  })

  it('should put the words given after the defaults, as they are: options of vitest and files', () => {
    expect(getTestCoverageWords('--run', ['--coverage.reportsDirectory=x', 'libs/regex'])).toEqual([
      '--run',
      '--coverage',
      '--reporter=dot',
      '--silent=passed-only',
      '--coverage.reportsDirectory=x',
      'libs/regex',
    ])
  })

  it('should leave a default out when the words given name that option themselves', () => {
    expect(getTestCoverageWords('--run', ['--reporter=verbose', '--silent=false'])).toEqual([
      '--run',
      '--coverage',
      '--reporter=verbose',
      '--silent=false',
    ])
  })
})
