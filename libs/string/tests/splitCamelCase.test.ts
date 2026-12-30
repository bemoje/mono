import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { splitCamelCase } from '../src/splitCamelCase'

describe(splitCamelCase.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(splitCamelCase('someCamelCase'), ['some', 'Camel', 'Case'], 'camel case')
      assert.deepStrictEqual(splitCamelCase('getHTMLText'), ['get', 'HTMLText'], 'a run of upper case')
    }).not.toThrow()
  })

  it('should give no words for the empty string, and one for a single letter', () => {
    expect(splitCamelCase('')).toEqual([])
    expect(splitCamelCase('a')).toEqual(['a'])
    expect(splitCamelCase('A')).toEqual(['A'])
  })

  it('should give the text as one word when no upper case letter follows another character', () => {
    expect(splitCamelCase('anotherword')).toEqual(['anotherword'])
    expect(splitCamelCase('camel18case')).toEqual(['camel18case'])
    expect(splitCamelCase('AB')).toEqual(['AB'])
  })

  it('should split a text of two characters as a longer one', () => {
    expect(splitCamelCase('ab')).toEqual(['ab'])
    expect(splitCamelCase('aB')).toEqual(['a', 'B'])
    expect(splitCamelCase('bA')).toEqual(['b', 'A'])
    expect(splitCamelCase('aWo')).toEqual(['a', 'Wo'])
    expect(splitCamelCase('aaaW')).toEqual(['aaa', 'W'])
  })

  it('should keep a digit or a special character with the word before it', () => {
    expect(splitCamelCase('camel18Case')).toEqual(['camel18', 'Case'])
    expect(splitCamelCase('camelCase18')).toEqual(['camel', 'Case18'])
    expect(splitCamelCase('camelCase$Word')).toEqual(['camel', 'Case$', 'Word'])
    expect(splitCamelCase('some_CamelCase')).toEqual(['some_', 'Camel', 'Case'])
  })

  it('should split after a single digit that follows one upper case letter', () => {
    expect(splitCamelCase('planB2Go')).toEqual(['plan', 'B2', 'Go'])
  })

  it('should give the same for the same text, called again', () => {
    for (const word of ['1Abc', '$Abc', '2Fast']) {
      const expected = [word.slice(0, 1), word.slice(1)]
      expect(splitCamelCase(word), word).toEqual(expected)
      expect(splitCamelCase(word), word).toEqual(expected)
    }
  })

  it('should take letters outside ASCII for letters', () => {
    expect(splitCamelCase('æbleGrødØl')).toEqual(['æble', 'Grød', 'Øl'])
    expect(splitCamelCase('ØL')).toEqual(['ØL'])
  })

  it('should keep a combining accent with its letter', () => {
    expect(splitCamelCase('cafe\u0301Bar')).toEqual(['cafe\u0301', 'Bar'])
    expect(splitCamelCase('aE\u0301B')).toEqual(['a', 'E\u0301B'])
  })

  // quadratic time would run into the timeout of the test
  it('should take linear time for a long run of combining marks', () => {
    const word = `A${'\u0301'.repeat(40_000)}`
    expect(splitCamelCase(word)).toEqual([word])
  })

  it('should take a string and give strings', () => {
    expectTypeOf(splitCamelCase).parameters.toEqualTypeOf<[word: string]>()
    expectTypeOf(splitCamelCase).returns.toEqualTypeOf<string[]>()
  })
})
