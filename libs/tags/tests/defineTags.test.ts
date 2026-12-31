import assert from 'node:assert'
import { defineTags } from '../src/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { filesTagged } from '../src/filesTagged'
import { indexTags } from '../src/indexTags'
import { it } from 'vitest'

describe(defineTags.name, () => {
  it('examples', () => {
    expect(() => {
      const tags = defineTags({
        ts: '**/*.ts',
        test: { files: '**/*.test.ts', what: 'a suite' },
        tracked: ['a.ts', 'c.test.ts'],
        kept: { all: ['ts', 'tracked'], not: ['test'] },
      })
      assert.deepStrictEqual(tags.names, ['ts', 'test', 'tracked', 'kept'])
      assert.deepStrictEqual(filesTagged(indexTags(tags, ['a.ts', 'b.ts', 'c.test.ts']), 'kept'), ['a.ts'])
    }).not.toThrow()
  })

  it('should not compile a name of no tag, in a definition or a query', () => {
    // @ts-expect-error: nowhere is no tag
    defineTags({ ts: '**/*.ts', mine: { any: ['nowhere'] } })
    const index = indexTags(defineTags({ ts: '**/*.ts', tracked: '**' }), [])
    expect(filesTagged(index, 'ts', '!tracked', { or: ['ts'] })).toEqual([])
    // @ts-expect-error: nowhere is no tag
    expect(filesTagged(index, '!nowhere')).toEqual([])
  })
})
