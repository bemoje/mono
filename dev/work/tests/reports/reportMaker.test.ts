import { describe } from 'vitest'
import { it } from 'vitest'
import { reportMaker } from '../../src/reports/reportMaker'

describe(reportMaker.name, () => {
  it.todo('should run one making at a time, the next when it has ended')
  it.todo('should not queue again a report that waits or is being made')
})
