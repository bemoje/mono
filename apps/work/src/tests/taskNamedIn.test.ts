import { describe } from 'vitest'
import { it } from 'vitest'
import { taskNamedIn } from '../pieces/taskNamedIn'

describe(taskNamedIn.name, () => {
  it.todo(
    'should name the one task of the plan that words name, by one number or by its whole title, and none for several'
  )
})
