import { describe } from 'vitest'
import { isReportStale } from '../../src/reports/isReportStale'
import { it } from 'vitest'

describe(isReportStale.name, () => {
  it.todo('should say that a report of another tree is stale, and one of the tree now is not')
  it.todo('should say that a report is stale by the commit or the ignored inputs only when it reads them')
  it.todo('should never say that a slow report is stale')
  it.todo('should not say that a report made since the look is stale')
})
