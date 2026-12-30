import { defineTags } from '../src/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { filesByTag } from '../src/filesByTag'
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
describe(filesByTag.name, () => {
  it('should group the paths by tag, and only those given', () => {
    expect(filesByTag(index)).toEqual({
      ts: ['libs/a/src/one.ts', 'libs/a/src/one.test.ts', 'x.temp.ts'],
      test: ['libs/a/src/one.test.ts'],
      source: ['libs/a/src/one.ts', 'libs/a/src/one.test.ts'],
      lib: ['libs/a/src/one.ts', 'libs/a/src/one.test.ts', 'libs/a/tsconfig.json'],
      config: ['libs/a/tsconfig.json', 'tsconfig.json'],
      tracked: ['libs/a/src/one.ts', 'libs/a/src/one.test.ts', 'libs/a/tsconfig.json', 'tsconfig.json', 'LICENSE'],
    })
    expect(filesByTag(index, ['LICENSE', 'nowhere']).tracked).toEqual(['LICENSE'])
    expect(filesByTag(index, ['LICENSE']).ts).toEqual([])
  })
})
