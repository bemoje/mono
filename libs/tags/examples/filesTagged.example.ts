import { defineTags } from '@bemoje/tags/defineTags'
import { filesTagged } from '../src/filesTagged'
import { indexTags } from '@bemoje/tags/indexTags'
import { or } from '@bemoje/tags/or'

const tags = defineTags({
  ts: '**/*.ts',
  test: '**/*.test.ts',
  source: '*/*/src/**',
  config: '**/*.config.ts',
})
const index = indexTags(tags, ['libs/a/src/a.ts', 'libs/a/tests/a.test.ts', 'vitest.config.ts'])

// ['libs/a/src/a.ts', 'vitest.config.ts']
filesTagged(index, 'ts', '!test', or('source', 'config'))
