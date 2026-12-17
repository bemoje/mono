import { describe } from 'vitest'
import { it } from 'vitest'
import { getTestsDependentOnChangesSinceLastPush } from '../getTestsDependentOnChangesSinceLastPush'

describe(getTestsDependentOnChangesSinceLastPush.name, () => {
  it.todo('should give undefined when the branch has no upstream')
  it.todo('should select the tests of the files changed since the last push')
  it.todo('should use the imports given in place of those of the repo')
})
