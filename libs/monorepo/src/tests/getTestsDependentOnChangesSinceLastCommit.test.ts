import { describe } from 'vitest'
import { it } from 'vitest'
import { getTestsDependentOnChangesSinceLastCommit } from '../getTestsDependentOnChangesSinceLastCommit'

describe(getTestsDependentOnChangesSinceLastCommit.name, () => {
  it.todo('should select a probe test that is new and imports nothing')
  it.todo('should not select the tests of the files of the last commit')
  it.todo('should use the imports given in place of those of the repo')
})
