import { describe } from 'vitest'
import { it } from 'vitest'
import { getChangedFilesSinceLastCommit } from '../getChangedFilesSinceLastCommit'

describe(getChangedFilesSinceLastCommit.name, () => {
  it.todo('should list a changed, a staged and a new file, and a deleted file')
  it.todo('should not list the files of the last commit when the working tree is clean')
  it.todo('should list a rename as its old and its new path')
  it.todo('should give a path with a space or a non-ASCII letter as it is')
  it.todo('should give paths from the given root')
})
