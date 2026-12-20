import { describe } from 'vitest'
import { it } from 'vitest'
import { pairsOfObject } from './pairsOfObject'

describe(pairsOfObject.name, () => {
  it.todo('should give the own enumerable string-keyed pairs')
  it.todo('should leave out symbol, inherited and non-enumerable keys')
  it.todo('should read an own __proto__ key as an own key')
})
