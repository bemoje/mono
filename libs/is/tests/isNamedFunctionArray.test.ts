import { describe } from 'vitest'
import { expect } from 'vitest'
import { isNamedFunctionArray } from '../src/isNamedFunctionArray'
import { it } from 'vitest'

describe(isNamedFunctionArray.name, () => {
  describe('valid', () => {
    it('named function array', () => {
      expect(isNamedFunctionArray([function f() {}])).toBe(true)
    })
  })
  describe('invalid', () => {
    it('not named function array', () => {
      expect(isNamedFunctionArray([() => {}])).toBe(false)
    })

    it('array with a hole or undefined', () => {
      const named = function f() {}
      const withHole = [named]
      withHole[2] = named
      expect(isNamedFunctionArray(withHole)).toBe(false)
      expect(isNamedFunctionArray(new Array(3))).toBe(false)
      expect(isNamedFunctionArray(Object.assign(new Array(2), [named]))).toBe(false)
      expect(isNamedFunctionArray([named, undefined])).toBe(false)
    })
  })
})
