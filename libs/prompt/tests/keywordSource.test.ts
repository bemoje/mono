import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { keywordSource } from '../src/keywordSource'

describe(keywordSource.name, () => {
  it('should give every choice before anything is typed, values as choices named by themselves', () => {
    const source = keywordSource(['apple', 'cherry'])
    expect(source(undefined)).toEqual([
      { value: 'apple', name: 'apple', short: 'apple' },
      { value: 'cherry', name: 'cherry', short: 'cherry' },
    ])
  })

  it('should give the choices with every keyword, best first, and keep the name as given for the answer', () => {
    const source = keywordSource([
      { value: 1, name: 'pineapple', description: 'A fruit' },
      { value: 2, name: 'apple pie', short: 'pie' },
      { value: 3, name: 'cherry' },
    ])
    const found = source('apple')
    expect(
      found.map(({ value }) => {
        return value
      })
    ).toEqual([2, 1])
    expect(
      found.map(({ name }) => {
        return colors.unstyle(name!)
      })
    ).toEqual(['apple pie', 'pineapple'])
    expect(
      found.map(({ short }) => {
        return short
      })
    ).toEqual(['pie', 'pineapple'])
    expect(found[1].description).toBe('A fruit')
  })

  it('should name a value that is not a string by itself as a string', () => {
    expect(keywordSource([42])('4')[0].short).toBe('42')
    expect(keywordSource([null])(undefined)[0].name).toBe('null')
  })
})
