import { describe } from 'vitest'
import { it } from 'vitest'
import { waitForEvent } from '../../src/waits/waitForEvent'

describe(waitForEvent.name, () => {
  it.todo('should return at once for a gate when none runs in the worktree, saying how the last one ended')
  it.todo('should say the tree the last run ended on and how long ago it ended')
  it.todo('should return once the gate that runs ends, naming its log when it failed')
  it.todo('should say that a gate was stopped, or that how it ended is no longer recorded')
  it.todo('should return at once for an agent when none of the work runs, saying who reported')
  it.todo(
    'should return once the last running agent of the work reports, not waiting for one that waits for the same'
  )
  it.todo('should look for dev at the gates of the main checkout and at the agents of no work')
  it.todo('should return at once for an answered question with its answer, and later once it is answered')
  it.todo('should exit 1 for a question that was dropped')
  it.todo('should return at once for a landed work, and later once it lands')
  it.todo('should exit 1 for the landing of a work that was given up')
  it.todo('should exit 3 past the limit, saying what it still waits for')
  it.todo('should record the wait only while it lasts')
  it.todo('should end as it saw when its record cannot be removed')
})
