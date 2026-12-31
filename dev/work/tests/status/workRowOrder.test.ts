import { describe } from 'vitest'
import { it } from 'vitest'
import { compareWorkRows } from '../../src/status/workRowOrder'

describe(compareWorkRows.name, () => {
  it.todo('should put the running first, the newest opened first')
  it.todo('should order what is up next as held, queued and specs, each the oldest first')
  it.todo('should order what was done today the newest first, and take no other day for today')
})
