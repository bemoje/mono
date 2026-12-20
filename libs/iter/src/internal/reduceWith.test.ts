import { describe } from 'vitest'
import { it } from 'vitest'
import { reduceWith } from './reduceWith'

describe(reduceWith.name, () => {
  it.todo('should reduce from the first value given, handing the reducer (accumulator, value, key)')
  it.todo('should reduce from the first value of the input when none is given, starting at the second')
  it.todo('should take undefined as a first value')
  it.todo('should give the first value on an input of one and none given')
  it.todo('should throw a TypeError on an empty input with no first value')
  it.todo('should give the first value given on an empty input')
})
