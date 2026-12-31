import { cruiseModules } from '../../../src/repo/graph/cruiseModules'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(cruiseModules.name, () => {
  it.todo('should give the modules that dependency-cruiser finds from the entries, with what each imports')
  it.todo('should read the tsconfig of the path it is given, and none without one')
  it.todo('should throw when dependency-cruiser gives its result as text')
})
