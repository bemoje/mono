import { describe } from 'vitest'
import { findTodoTests } from '../../../src/lib/test/findTodoTests'
import { it } from 'vitest'

describe(findTodoTests.name, () => {
  it.todo('should give the tests only named of every file, in the order of the files')
  it.todo('should skip a file that is not there')
})
