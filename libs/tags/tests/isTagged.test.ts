import { defineTags } from '../src/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { indexTags } from '../src/indexTags'
import { isTagged } from '../src/isTagged'
import { it } from 'vitest'
import { or } from '../src/or'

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
describe(isTagged.name, () => {
  it('should ask one path, as the index would', () => {
    expect(index.paths.length).toBe(6)
    expect(isTagged(tags, 'libs/a/src/one.ts', 'ts', '!test')).toBe(true)
    expect(isTagged(tags, 'libs/a/src/one.test.ts', 'ts', '!test')).toBe(false)
    expect(isTagged(tags, 'tsconfig.json', or('test', 'config'))).toBe(true)
    expect(isTagged(tags, 'x.temp.ts', 'tracked')).toBe(false)
    expect(isTagged(tags, 'anything')).toBe(true)
  })
})
