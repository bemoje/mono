import { describe } from 'vitest'
import { it } from 'vitest'
import { keptStatus } from '../../src/server/keptReads'

describe(keptStatus.name, () => {
  it.todo(
    'should gather what stands again after an event, a moved branch and an edited paper, and read the agents each time'
  )
  it.todo("should read a worktree's files again after an edit, a git add, a commit and a moved dev")
})
