import { describe } from 'vitest'
import { it } from 'vitest'

describe('api', () => {
  it.todo(
    'POST /api/answer > should answer 409 with who settled the question, when and the answer, when it is settled'
  )
  it.todo('POST /api/answer > should answer 400 for a number no question has')
  it.todo('POST /api/events > should answer 409 with the settling event for a thing put off and settled before')
  it.todo('POST /api/events > should answer 400 for a settled that names nothing open, and for how answered')
  it.todo('POST /api/work/close > should answer 409 with when and how a piece closed before was closed')
  it.todo('POST /api/laws/change and repeal > should answer 409 for a repealed law, at the time of its note')
  it.todo('POST /api/laws/repeal > should let one of two repeals at once win, and answer the other 409')
  it.todo('POST /api/answer > should let one of two answers at once win, and answer the other 409')
  it.todo('409 > should hold no absolute path and nothing of the environment')
})
