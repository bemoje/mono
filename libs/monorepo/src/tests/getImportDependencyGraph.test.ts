import { describe } from 'vitest'
import { it } from 'vitest'
import { getImportDependencyGraph } from '../getImportDependencyGraph'

describe(getImportDependencyGraph.name, () => {
  it.todo('should list the local and workspace imports of each file')
  it.todo('should not follow a type-only import')
  it.todo('should leave out packages, built-ins and imports that do not resolve')
})
