import { describe } from 'vitest'
import { it } from 'vitest'
import { untilRejected } from './untilRejected'

describe(untilRejected.name, () => {
  it.todo('should call the callback with its arguments and give what it gives')
  it.todo('should start no call once one has rejected, and give the rejected promise')
  it.todo('should start no callback once one rejects, run with a concurrency')
  it.todo('should leave no rejection unhandled')
})
