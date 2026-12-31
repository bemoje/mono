import { describe } from 'vitest'
import { it } from 'vitest'
import { filesOfWorktree } from '../../src/works/workFiles'

describe(filesOfWorktree.name, () => {
  it.todo("should give a worktree's files with what each gained and lost, committed or not, and those not tracked")
  it.todo('should add up the files of commits, and leave out one made and removed again')
})
