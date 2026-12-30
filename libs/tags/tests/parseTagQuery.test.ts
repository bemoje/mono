import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { parseTagQuery } from '../src/parseTagQuery'

describe(parseTagQuery.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(parseTagQuery(['ts', '!test', 'source+config']), {
        query: ['ts', '!test', { or: ['source', 'config'] }],
        problems: [],
      })
    }).not.toThrow()
  })

  it('should name what is no tag, and leave out an empty word', () => {
    expect(parseTagQuery(['ts', '!nowhere', '', '!', '+'], ['ts'])).toEqual({
      query: ['ts', '!nowhere'],
      problems: [
        'nowhere is no tag, so it selects nothing.',
        '"" names no tag, and is left out.',
        '"!" names no tag, and is left out.',
        '"" names no tag, and is left out.',
        '"" names no tag, and is left out.',
      ],
    })
  })
})
