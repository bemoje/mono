import { describe } from 'vitest'
import { it } from 'vitest'

describe('orderLines', () => {
  it.todo(
    "recordedOrder > should take the latest order-set, and give its lines matched and Up next without a plan's"
  )
  it.todo('recordedOrder > should give nothing when no order was recorded')
  it.todo('orderLines > should match "w-2 task 12: ..." to task 12 of w-2, and leave it out of Up next')
  it.todo('orderLines > should match a line naming no piece to a task of the piece the order was recorded with')
  it.todo('orderLines > should match a line to its piece by w-N or by handle, not by a path or a longer name')
  it.todo('orderLines > should match no task for a line naming several ("tasks 1 and 2", "tasks 2 to 9")')
  it.todo(
    'orderLines > should match no task for a number the plan does not have, and nothing for a line naming nothing'
  )
  it.todo(
    'orderLines > should leave out of Up next a line naming several tasks of the plan, all done, a range whole'
  )
  it.todo('taskNamedIn > should take a task whose whole title the words hold, in any case, and none when two do')
  it.todo('taskNamedIn > should not take a title that is only a part of a longer word')
})
