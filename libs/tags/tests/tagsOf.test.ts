import { defineTags } from '../src/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { indexTags } from '../src/indexTags'
import { it } from 'vitest'
import { tagsOf } from '../src/tagsOf'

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
describe(tagsOf.name, () => {
  it('should give the tags of a path, and none of a path not in the index', () => {
    expect(tagsOf(index, 'libs/a/src/one.test.ts')).toEqual(['ts', 'test', 'source', 'lib', 'tracked'])
    expect(tagsOf(index, 'LICENSE')).toEqual(['tracked'])
    expect(tagsOf(index, 'nowhere')).toEqual([])
  })
})
