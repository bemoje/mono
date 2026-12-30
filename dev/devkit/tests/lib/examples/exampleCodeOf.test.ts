import { describe } from 'vitest'
import { it } from 'vitest'
import { exampleCodeOf } from '../../../src/lib/examples/exampleCodeOf'

describe(exampleCodeOf.name, () => {
  it.todo('should leave out the import of what it shows, and keep every other import and the blank lines')
  it.todo('should give the code of an example that imports nothing by a relative path as it is')
  it.todo('should throw for a word that starts with an at sign, and let one in a package name stand')
})
