import { and } from '../src/and'
import { defineTags } from '@bemoje/tags/defineTags'
import { filesTagged } from '@bemoje/tags/filesTagged'
import { indexTags } from '@bemoje/tags/indexTags'
import { or } from '@bemoje/tags/or'

const tags = defineTags({
  lib: 'libs/**',
  source: '*/*/src/**',
  config: '**/*.config.ts',
})
const index = indexTags(tags, ['libs/a/src/a.ts', 'apps/b/src/b.ts', 'vitest.config.ts'])

// ['libs/a/src/a.ts', 'vitest.config.ts']
filesTagged(index, or(and('lib', 'source'), 'config'))
