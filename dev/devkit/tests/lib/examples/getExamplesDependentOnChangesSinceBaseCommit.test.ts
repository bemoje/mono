import { describe } from 'vitest'
import { it } from 'vitest'
import { getExamplesDependentOnChangesSinceBaseCommit } from '../../../src/lib/examples/getExamplesDependentOnChangesSinceBaseCommit'

describe(getExamplesDependentOnChangesSinceBaseCommit.name, () => {
  it.todo('should give the examples that changed and those that import a changed file, directly or through others')
  it.todo('should give the example of a type that changed')
  it.todo(
    'should give every example when a file that decides every test changed, and when there is no base commit'
  )
})
