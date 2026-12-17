import { describe } from 'vitest'
import { it } from 'vitest'
import { getTestsDependentOnFiles } from '../getTestsDependentOnFiles'

describe(getTestsDependentOnFiles.name, () => {
  it.todo('should select a changed test that nothing imports')
  it.todo('should select every test that depends on a changed file, directly or through other files')
  it.todo('should select no test for a file that no test depends on')
  it.todo('should give each test once, sorted')
})
