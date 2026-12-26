import { describe } from 'vitest'
import { it } from 'vitest'
import { matCreate } from '../matCreate'

describe(matCreate.name, () => {
  it.todo('should make rows by cols zeros')
  it.todo('should make a matrix of one row and one column')
  it.todo('should make rows that do not share an array')
  it.todo('should throw a RangeError for rows that are not a positive integer: zero, negative, fraction, NaN')
  it.todo('should throw a RangeError for cols that are not a positive integer: zero, negative, fraction, NaN')
})
