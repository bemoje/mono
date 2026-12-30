import { describe } from 'vitest'
import { it } from 'vitest'

describe('example-link', () => {
  it.todo(
    'should let a file with neither the import nor the link stand, and one with both, for a value and for a type'
  )
  it.todo('should refuse the import without the link, and the link without the import')
  it.todo(
    'should refuse the import of the example of another file, and one that is not a type import under the name of the link'
  )
  it.todo('should refuse a link in the TSDoc of anything but the export named as the file')
  it.todo('should refuse an example file that does not import what it shows by its name')
  it.todo('should refuse an example file that imports another file by a relative path, and let a package stand')
  it.todo('should leave alone a file in the folder of the examples that is no example file')
  it.todo('should take the folders and the prefix of its options')
})
