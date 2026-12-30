import { expectRangeError } from './helpers/expectRangeError'
import { NOT_POSITIVE_INTEGERS } from './helpers/NOT_POSITIVE_INTEGERS'
import { sharesRow } from './helpers/sharesRow'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { matCreate } from '../src/matCreate'

describe(matCreate.name, () => {
  it('should make rows by cols zeros', () => {
    expect(matCreate(3, 2)).toStrictEqual([
      [0, 0],
      [0, 0],
      [0, 0],
    ])
  })

  it('should make a matrix of one row and one column', () => {
    expect(matCreate(1, 1)).toStrictEqual([[0]])
  })

  it('should make rows that do not share an array', () => {
    const [first, second] = matCreate(2, 2)
    expect(sharesRow([first], [second])).toBe(false)
  })

  it('should throw a RangeError for rows that are not a positive integer: zero, negative, fraction, NaN', () => {
    for (const rows of NOT_POSITIVE_INTEGERS) {
      expectRangeError(() => {
        return matCreate(rows, 1)
      }, `rows to be a positive integer, got ${rows}`)
    }
  })

  it('should throw a RangeError for cols that are not a positive integer: zero, negative, fraction, NaN', () => {
    for (const cols of NOT_POSITIVE_INTEGERS) {
      expectRangeError(() => {
        return matCreate(1, cols)
      }, `cols to be a positive integer, got ${cols}`)
    }
  })
})
