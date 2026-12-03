import { areTagsDisjoint } from '../areTagsDisjoint'
import { defineTags } from '../defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { indexTags } from '../indexTags'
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
describe(areTagsDisjoint.name, () => {
  it('should tell whether no path has both tags', () => {
    expect(areTagsDisjoint(index, 'test', 'config')).toBe(true)
    expect(areTagsDisjoint(index, 'test', 'source')).toBe(false)
    expect(areTagsDisjoint(index, 'nowhere' as never, 'nowhere' as never)).toBe(true)
  })
})
