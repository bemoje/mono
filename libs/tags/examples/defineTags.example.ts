import { defineTags } from '../src/defineTags'

defineTags({
  ts: '**/*.ts',
  test: { files: '**/*.test.ts', what: 'a vitest suite' },
  published: { files: 'src/**', all: ['ts'], not: ['test'] },
})
