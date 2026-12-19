import { getImportedPackageNames } from '../getImportedPackageNames'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(getImportedPackageNames.name, () => {
  it.todo('should give scoped and subpath imports as package names')
  it.todo('should leave out built-in modules')
  it.todo('should count type imports')
})
