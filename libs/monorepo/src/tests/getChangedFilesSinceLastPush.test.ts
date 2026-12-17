import { describe } from 'vitest'
import { it } from 'vitest'
import { getChangedFilesSinceLastPush } from '../getChangedFilesSinceLastPush'

describe(getChangedFilesSinceLastPush.name, () => {
  it.todo('should give undefined when the branch has no upstream')
  it.todo('should list the files of the unpushed commits and of the working tree')
  it.todo('should list a deleted file and a rename as its old and its new path')
  it.todo('should give a path with a space or a non-ASCII letter as it is')
})
