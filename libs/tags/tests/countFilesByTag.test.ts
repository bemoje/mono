import { countFilesByTag } from '../src/countFilesByTag'
import { defineTags } from '../src/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { indexTags } from '../src/indexTags'
import { it } from 'vitest'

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
describe(countFilesByTag.name, () => {
  it('should count the paths of each tag, of only those given', () => {
    expect(countFilesByTag(index)).toEqual({ ts: 3, test: 1, source: 2, lib: 3, config: 2, tracked: 5 })
    expect(countFilesByTag(index, ['tsconfig.json'])).toEqual({
      ts: 0,
      test: 0,
      source: 0,
      lib: 0,
      config: 1,
      tracked: 1,
    })
  })
})
