import { describe } from 'vitest'
import { it } from 'vitest'
import { sortByRanks } from './sortByRanks'

describe(sortByRanks.name, () => {
  it.todo('should order the values by ranks of number, string, bigint and Date')
  it.todo('should keep equal elements in their order')
  it.todo('should put NaN ranks and invalid Dates last')
  it.todo('should give a new array and leave the input unchanged')
})
