import { and } from '../and'
import assert from 'node:assert'
import { defineTags } from '../defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { filesTagged } from '../filesTagged'
import { indexTags } from '../indexTags'
import { it } from 'vitest'
import { or } from '../or'

const tags = defineTags({
  ts: '**/*.ts',
  test: { files: '**/*.test.ts', what: 'a vitest suite' },
  source: 'libs/*/src/**',
  lib: 'libs/**',
  config: ['tsconfig.json', 'libs/*/tsconfig.json'],
  tracked: ['**', '!**/*.temp.ts'],
})
const paths = [
  'libs/a/src/one.ts',
  'libs/a/src/one.test.ts',
  'libs/a/tsconfig.json',
  'tsconfig.json',
  'x.temp.ts',
  'LICENSE',
]
const index = indexTags(tags, paths)
describe(filesTagged.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(filesTagged(index, 'ts', '!test', 'lib'), ['libs/a/src/one.ts'])
      assert.deepStrictEqual(filesTagged(index, or('test', 'config'), 'lib'), [
        'libs/a/src/one.test.ts',
        'libs/a/tsconfig.json',
      ])
    }).not.toThrow()
  })

  it('should select every path for no query, and none for a fact a path lacks', () => {
    expect(filesTagged(index)).toEqual(paths)
    expect(filesTagged(index, '!tracked')).toEqual(['x.temp.ts'])
    expect(filesTagged(index, 'nowhere' as never)).toEqual([])
  })

  it('should take and inside or', () => {
    expect(filesTagged(index, or(and('source', '!test'), 'config'))).toEqual([
      'libs/a/src/one.ts',
      'libs/a/tsconfig.json',
      'tsconfig.json',
    ])
  })
})
