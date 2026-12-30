import { describe } from 'vitest'
import { expect } from 'vitest'
import { isStringArray } from '../src/isStringArray'
import { it } from 'vitest'

describe(isStringArray.name, () => {
  describe('valid', () => {
    it('string array', () => {
      expect(isStringArray(['a'])).toBe(true)
      expect(isStringArray(['a', 'b'])).toBe(true)
    })

    it('empty array', () => {
      expect(isStringArray([])).toBe(true)
    })
  })

  describe('invalid', () => {
    it('not string array', () => {
      expect(isStringArray([1, 2])).toBe(false)
    })

    it('array with a hole or undefined', () => {
      const withHole = ['a']
      withHole[2] = 'c'
      expect(isStringArray(withHole)).toBe(false)
      expect(isStringArray(new Array(3))).toBe(false)
      expect(isStringArray(Object.assign(new Array(2), ['a']))).toBe(false)
      expect(isStringArray(['a', undefined])).toBe(false)
    })

    it('not array', () => {
      expect(isStringArray(new Set(['a']))).toBe(false)
    })
  })
})
