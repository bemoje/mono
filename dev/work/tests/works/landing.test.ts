import { describe } from 'vitest'
import { isLanded } from '../../src/works/landing'
import { landRefusal } from '../../src/works/landing'
import { it } from 'vitest'

describe(landRefusal.name, () => {
  it.todo('should let a work through whose subtasks are done but for its gates')
  it.todo(
    'should refuse a held work, one with no definition, and one with a subtask not done, saying what it owes'
  )
  it.todo('should refuse while an agent of the work runs, naming it, and while a gate runs in its worktree')
  it.todo('should refuse with no branch, with no worktree, and with a worktree on another branch')
  it.todo(
    'should refuse an unfinished rebase before the files that are not committed, and name the brief that resolves it'
  )
  it.todo('should refuse a worktree that is not clean, naming its files')
  it.todo('should refuse a main checkout that is not on dev, and a dev that lacks commits of the origin')
})

describe(isLanded.name, () => {
  it.todo('should hold for a recorded landing until a commit is made on its branch, and with its branch gone')
})
