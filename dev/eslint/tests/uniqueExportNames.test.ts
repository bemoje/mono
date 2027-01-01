import * as vitest from 'vitest'
import { Linter } from 'eslint'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { bemojePlugin } from '../src/bemojePlugin'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { uniqueExportNames } from '../src/uniqueExportNames'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

// The rule lists real files, from ESLint's cwd, so the test makes them. The RuleTester lints from the directory of
// `tsconfigRootDir` when the filename of a test is relative.
const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'unique-export-names-')))
vitest.afterAll(() => {
  return removeWhenFree(root)
})

const write = (file: string, content = '') => {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
  fs.writeFileSync(path.join(root, file), content)
}

for (const file of [
  'libs/a/src/foo.ts',
  'libs/b/src/foo.ts',
  'libs/c/src/types/foo.ts',
  'libs/a/src/bar.ts',
  'libs/a/src/types/bar.ts',
  'libs/a/src/Timer.ts',
  'libs/b/src/timer.ts',
  'libs/a/src/unique.ts',
  'libs/a/src/index.ts',
  'libs/b/src/index.ts',
  'libs/a/src/types/index.ts',
  'libs/a/src/util.test.ts',
  'libs/b/src/util.test.ts',
  'libs/a/src/thing.d.ts',
  'libs/b/src/thing.d.ts',
  'libs/a/src/same.ts',
  'libs/a/src/same.mts',
  'libs/a/src/internal/unique.ts',
  'libs/x/src/foo.ts',
]) {
  write(file)
}

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { tsconfigRootDir: root } } })

const FILES: readonly string[] = ['libs/*/src/*.{ts,mts}', 'libs/*/src/types/*.{ts,mts}', '!libs/x/**']
const options: readonly [{ files: string[] }] = [{ files: [...FILES] }]
const duplicate = (name: string, others: string) => {
  return { messageId: 'duplicate-export-name', data: { name, others } } as const
}

ruleTester.run('unique-export-names', uniqueExportNames, {
  valid: [
    { code: `export const unique = 1`, filename: 'libs/a/src/unique.ts', options },
    // Case counts
    { code: `export class Timer {}`, filename: 'libs/a/src/Timer.ts', options },
    // Never counted: an index, and a file with a semantic extname prefix
    { code: `export * from './foo'`, filename: 'libs/a/src/index.ts', options },
    { code: `export * from './bar'`, filename: 'libs/a/src/types/index.ts', options },
    { code: `test()`, filename: 'libs/a/src/util.test.ts', options },
    { code: `export const thing = 1`, filename: 'libs/a/src/thing.d.ts', options },
    // Two files of one name in the same directory
    { code: `export const same = 1`, filename: 'libs/a/src/same.ts', options },
    // Not a file of the globs: in another directory, or left out by `!`
    { code: `export const unique = 1`, filename: 'libs/a/src/internal/unique.ts', options },
    { code: `export const foo = 1`, filename: 'libs/x/src/foo.ts', options },
    // Not on disk
    { code: `export const foo = 1`, filename: 'libs/d/src/foo.ts', options },
    // With no globs, the rule does nothing
    { code: `export const foo = 1`, filename: 'libs/a/src/foo.ts' },
    { code: `export const foo = 1`, filename: 'libs/a/src/foo.ts', options: [{ files: [] }] },
  ],
  invalid: [
    {
      code: `export const other = 1\nexport function foo() {}`,
      filename: 'libs/a/src/foo.ts',
      options,
      errors: [{ ...duplicate('foo', 'libs/b/src/foo.ts, libs/c/src/types/foo.ts'), line: 2, column: 1 }],
    },
    {
      code: `export type foo = 1`,
      filename: 'libs/c/src/types/foo.ts',
      options,
      errors: [duplicate('foo', 'libs/a/src/foo.ts, libs/b/src/foo.ts')],
    },
    // In the same lib
    {
      code: `const bar = 1\nexport { bar }`,
      filename: 'libs/a/src/bar.ts',
      options,
      errors: [{ ...duplicate('bar', 'libs/a/src/types/bar.ts'), line: 2, column: 10 }],
    },
    // No export of the file's name: on the first token
    {
      code: `\n\nexport const other = 1`,
      filename: 'libs/b/src/foo.ts',
      options,
      errors: [{ ...duplicate('foo', 'libs/a/src/foo.ts, libs/c/src/types/foo.ts'), line: 3, column: 1 }],
    },
    // An empty file
    {
      code: ``,
      filename: 'libs/b/src/foo.ts',
      options,
      errors: [{ ...duplicate('foo', 'libs/a/src/foo.ts, libs/c/src/types/foo.ts'), line: 1, column: 1 }],
    },
    // The full message
    {
      code: `export const bar = 1`,
      filename: 'libs/a/src/types/bar.ts',
      options: [{ files: ['libs/*/src/*.ts', 'libs/*/src/types/*.ts'] }],
      errors: [duplicate('bar', 'libs/a/src/bar.ts')],
    },
  ],
})

vitest.describe('the listing of the files', () => {
  vitest.afterEach(() => {
    return vitest.vi.restoreAllMocks()
  })

  const lint = (files: string[], filename: string) => {
    return new Linter({ cwd: root })
      .verify(
        `export const fresh = 1`,
        [
          {
            files: ['**/*.ts'],
            plugins: { bemoje: bemojePlugin },
            rules: { 'bemoje/unique-export-names': ['error', { files }] },
          },
        ],
        path.join(root, filename)
      )
      .map((message) => {
        return message.message
      })
  }

  vitest.it('is made once and used for five seconds, then made again', () => {
    const files = ['fresh/*/*.ts']
    write('fresh/one/fresh.ts')
    const now = vitest.vi.spyOn(Date, 'now').mockReturnValue(1_000_000)
    vitest.expect(lint(files, 'fresh/one/fresh.ts')).toEqual([])

    // A file of the same name is added: the listing does not have it yet
    write('fresh/two/fresh.ts')
    now.mockReturnValue(1_004_999)
    vitest.expect(lint(files, 'fresh/one/fresh.ts')).toEqual([])

    now.mockReturnValue(1_005_000)
    vitest
      .expect(lint(files, 'fresh/one/fresh.ts'))
      .toEqual([
        '"fresh" is also exported by fresh/two/fresh.ts. A name is exported by one file only: rename one of them.',
      ])
  })
})
