import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { wordOf } from '../../src/internal/wordOf'

describe(wordOf.name, () => {
  it('should name what was given, and say what to do about a null and a Promise', () => {
    const words: [unknown, string][] = [
      [null, 'null: for none, give an empty one'],
      [undefined, 'undefined: for none, give an empty one'],
      [1, 'a number'],
      ['ab', 'a string'],
      [new Set(), 'an iterable'],
      [{ [Symbol.asyncIterator]: () => {} }, 'an async iterable'],
      [{ a: 1 }, 'a plain object'],
      [Promise.resolve(), 'a Promise: await it first'],
      [new Date(), 'an instance of Date'],
      [Object.create({}), 'an object with another prototype'],
    ]
    for (const [value, word] of words) {
      expect(wordOf(value)).toBe(word)
    }
    expectTypeOf(wordOf).toEqualTypeOf<(refused: unknown) => string>()
  })
})
