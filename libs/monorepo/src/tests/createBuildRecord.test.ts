import { createBuildRecord } from '../createBuildRecord'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(createBuildRecord.name, () => {
  it.todo('should say isCurrent is false for a missing built file')
  it.todo('should say isCurrent is false when an input is dirty')
  it.todo('should say isCurrent is false when an input is a new file')
  it.todo('should say isCurrent is false when the recorded commit is bad')
  it.todo('should say isCurrent is true when the build is clean')
})
