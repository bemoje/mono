import { describe } from 'vitest'
import { it } from 'vitest'
import { reduceWithAsync } from './reduceWithAsync'

describe(reduceWithAsync.name, () => {
  it.todo('should reduce from the first value given, handing the reducer (accumulator, value, key, ctx)')
  it.todo('should reduce from the first value of the input when none is given, starting at the second')
  it.todo('should take undefined as a first value')
  it.todo('should give the first value on an input of one and none given')
  it.todo('should reject with a TypeError on an empty input with no first value')
  it.todo('should await each reducer before the next starts')
  it.todo('should take a reducer that gives a value or a promise')
  it.todo('should read an AsyncIterable and an Iterable')
  it.todo('should start no reducer after stop, and give what the last one gave')
  it.todo('should read the input no further after stop')
})
