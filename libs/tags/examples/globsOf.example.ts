import { defineTags } from '@bemoje/tags/defineTags'
import { globsOf } from '../src/globsOf'

const tags = defineTags({
  ts: '**/*.ts',
  code: ['**/*.ts', '**/*.js'],
  lib: 'libs/**',
  ignored: '**/node_modules/**',
})

// { ok: true, include: ['**/*.ts', '**/*.js'], exclude: ['**/node_modules/**'] }
globsOf(tags, 'code', '!ignored')

// { ok: false, reason: '"ts" and "lib" both have to match, which globs do not say.' }
globsOf(tags, 'ts', 'lib')
