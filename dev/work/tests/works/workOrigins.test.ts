import { describe } from 'vitest'
import { it } from 'vitest'
import { originNamed } from '../../src/works/workOrigins'

describe(originNamed.name, () => {
  it.todo('should name a work or a task by any of its names, a question by its number and an event by its id')
  it.todo(
    'should refuse a name that fits nothing or several things, and a queued item with the command that ties it'
  )
  it.todo('should give what a work came from, by a work, an event and a queued item, and what it led to')
})
