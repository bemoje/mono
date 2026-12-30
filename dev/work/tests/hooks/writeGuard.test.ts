import { describe } from 'vitest'
import { it } from 'vitest'
import { writeRefusal } from '../../src/hooks/writeGuard'

describe(writeRefusal.name, () => {
  it.todo('should let an agent of a work write in its worktree and the directory of its work, and name them else')
  it.todo('should refuse a lookup and an agent of a closed work any write inside the repository')
  it.todo('should let an agent not yet joined write in the worktree and the directory of any open work')
  it.todo('should let every agent write outside the repository, and an agent of a task anywhere')
  it.todo('should judge a path by what it leads to, through "..", another case and a junction')
})
