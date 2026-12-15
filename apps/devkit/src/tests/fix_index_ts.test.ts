import { describe } from 'vitest'
import { fixIndexTs } from '../commands/fix_index_ts'
import { it } from 'vitest'

describe(fixIndexTs.name, () => {
  it.todo(
    'should write the index, its test and the exports, remove the old test, and name each file from the root'
  )
  it.todo('should write and name nothing when nothing changed')
  it.todo('should write the index of a lib that exports nothing as a module, not an empty file')
  it.todo('should fail for what breaks the rule of what a lib exports, after it wrote what it could')
  it.todo('should only check without isFix: write and remove nothing, and fail once naming every file and problem')
})
