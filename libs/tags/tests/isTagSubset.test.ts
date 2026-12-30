import { defineTags } from '../src/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { indexTags } from '../src/indexTags'
import { isTagSubset } from '../src/isTagSubset'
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
describe(isTagSubset.name, () => {
  it('should tell whether every path of one tag has the other', () => {
    expect(isTagSubset(index, 'test', 'ts')).toBe(true)
    expect(isTagSubset(index, 'ts', 'test')).toBe(false)
    expect(isTagSubset(index, 'nowhere' as never, 'ts')).toBe(true)
    expect(isTagSubset(index, 'test', 'nowhere' as never)).toBe(false)
  })
})
