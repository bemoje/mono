import { describe } from 'vitest'
import { it } from 'vitest'
import { withExampleLink } from '../../../src/lib/examples/withExampleLink'

describe(withExampleLink.name, () => {
  it.todo('should add the import after the last one, and at the top of a file with none')
  it.todo('should end the TSDoc of the export with the link, after its tags, and open one of a single line')
  it.todo('should make a TSDoc of the link alone for an export with none, above a directive')
  it.todo('should put the link on the first of the overloads, and on a value, a class and a type')
  it.todo('should add only what is missing, and change nothing where both are there')
  it.todo('should throw for a file that declares no such export, as one that exports it again from a package')
})
