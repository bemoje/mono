import { describe } from 'vitest'
import { it } from 'vitest'
import { getImportDependentsGraphRecursive } from '../getImportDependentsGraphRecursive'

describe(getImportDependentsGraphRecursive.name, () => {
  it.todo('should give the dependents of each file, directly and through other files')
  it.todo('should give only the given files that are imported by one')
  it.todo('should end on a circular import')
})
