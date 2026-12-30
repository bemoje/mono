import { defineTags } from '@bemoje/tags/defineTags'
import { filesTagged } from '@bemoje/tags/filesTagged'
import { indexTags } from '@bemoje/tags/indexTags'
import { or } from '../src/or'

const tags = defineTags({
  ts: '**/*.ts',
  source: '*/*/src/**',
  config: '**/*.config.*',
})
const index = indexTags(tags, ['libs/a/src/a.ts', 'libs/a/src/a.css', 'vitest.config.ts'])

// ['libs/a/src/a.ts', 'vitest.config.ts']
filesTagged(index, 'ts', or('source', 'config'))
