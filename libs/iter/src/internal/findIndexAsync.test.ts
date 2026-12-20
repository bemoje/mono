import { describe } from 'vitest'
import { findIndexAsync } from './findIndexAsync'
import { it } from 'vitest'

describe(findIndexAsync.name, () => {
  it.todo('should give the least index the predicate holds for')
  it.todo('should give -1 when it holds for none, and on an empty input')
  it.todo('should hand the callback (value, index, array)')
  it.todo('should await a predicate that gives a promise')
  it.todo('should start the callbacks in index order')
  it.todo('should start all callbacks at once with no concurrency')
  it.todo('should run at most concurrency callbacks at once')
  it.todo('should start no callback once the answer is known')
  it.todo('should start no callback once one rejects')
  it.todo('should reject when a callback rejects or throws')
  it.todo('should reject with a RangeError on a concurrency that is not a whole number above 0')
})
