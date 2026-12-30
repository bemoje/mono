import { describe } from 'vitest'
import { withAddedSubtask } from '../../src/works/specText'
import { it } from 'vitest'

describe(withAddedSubtask.name, () => {
  it.todo('should put the subtask after all that the last one says, numbered next, and in the table of contents')
  it.todo('should refuse a line that is no subtask')
})
