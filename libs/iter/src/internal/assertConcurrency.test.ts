import { assertConcurrency } from './assertConcurrency'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(assertConcurrency.name, () => {
  it.todo('should take undefined and a whole number above 0')
  it.todo('should throw a RangeError on 0, a negative, a fraction, NaN and Infinity')
})
