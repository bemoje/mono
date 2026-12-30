import { describe } from 'vitest'
import { isInWorktreeOfNoWork } from '../../src/hooks/writeGuard'
import { it } from 'vitest'
import { standingOfWriter } from '../../src/hooks/writeGuard'
import { writeRefusal } from '../../src/hooks/writeGuard'

describe(standingOfWriter.name, () => {
  it.todo(
    'should tell an agent not yet joined by the call that dispatched it, and one of no known call by neither'
  )
})

describe(writeRefusal.name, () => {
  it.todo('should let an agent of a work write in its worktree and the directory of its work, and name them else')
  it.todo('should refuse a lookup and an agent of a closed work any write inside the main checkout')
  it.todo('should let an agent of no known call write in the worktree and the directory of any open work')
  it.todo('should let every agent write outside the repository, and an agent of a task anywhere')
  it.todo('should judge a path by what it leads to, through "..", another case, a junction and a link to nothing')
})

describe(isInWorktreeOfNoWork.name, () => {
  it.todo(
    'should hold in a worktree of no work, and not in the main checkout, a worktree of a work or one that is gone'
  )
})
