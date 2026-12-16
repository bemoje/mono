import { describe } from 'vitest'
import { expect } from 'vitest'
import { getCoverageSummaryFilepath } from '../lib/getCoverageSummaryFilepath'
import { it } from 'vitest'

describe(getCoverageSummaryFilepath.name, () => {
  it('should give the summary in the folder of the coverage report of repo.config.ts', () => {
    expect(getCoverageSummaryFilepath('C:/repo')).toBe('C:/repo/.dist/coverage/coverage-summary.json')
  })
})
