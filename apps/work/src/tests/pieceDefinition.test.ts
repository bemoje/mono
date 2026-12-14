import { describe } from 'vitest'
import { it } from 'vitest'
import { readDefinition } from '../pieces/pieceDefinition'
import { withOwnTasks } from '../pieces/pieceDefinition'

describe(readDefinition.name, () => {
  it.todo('should read the reviews, and each task with its title, model and split reason')
  it.todo('should read a review line that is not there as no, one in any case, and the first of two')
  it.todo(
    "should give a problem for a task with no model, the blank plan's (<model>) too, and for a split reason missing after the first task, other than model or scope, or on the first"
  )
  it.todo(
    'should give every problem at once: a review line neither yes nor no, no task line, tasks not numbered 1 to N in order'
  )
  it.todo('should read no line inside a fenced code block')
})

describe(withOwnTasks.name, () => {
  it.todo(
    "should keep only the piece's own tasks, all with none said, and give a problem when they are none of the plan's"
  )
})
