import { describe } from 'vitest'
import { it } from 'vitest'
import { pageDeskOf } from '../../src/server/pageDesk'

describe(pageDeskOf.name, () => {
  it.todo(
    'should reject what waits when the thread throws, ends or takes too long, and answer the next by a new one'
  )
  it.todo('should reject what waits and what is asked later once it is closed')
})
