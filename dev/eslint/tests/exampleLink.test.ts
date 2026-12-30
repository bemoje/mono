import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { exampleLink } from '../src/exampleLink'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const IMPORT = "import type * as example from '../examples/foo.example'"
const LINK = '/** @see {@link example} */'

const lines = (...text: string[]) => {
  return text.join('\n')
}
const source = (...text: string[]) => {
  return { filename: 'libs/x/src/foo.ts', code: lines(...text) }
}
const exampleFile = (...text: string[]) => {
  return { filename: 'libs/x/examples/foo.example.ts', code: lines(...text) }
}
const noImport = { messageId: 'no-import', data: { expected: IMPORT }, line: 1 } as const
const otherImport = { messageId: 'other-import', data: { expected: IMPORT }, line: 1 } as const
const misplacedLink = { messageId: 'misplaced-link', data: { name: 'foo' }, line: 2 } as const
const shownNotImported = { messageId: 'shown-not-imported', data: { name: 'foo', source: 'src' } } as const
const otherFile = { messageId: 'other-file', data: { name: 'foo' } } as const

new RuleTester().run('example-link', exampleLink, {
  valid: [
    {
      name: 'neither the import nor the link',
      ...source("import { bar } from './bar'", 'export const foo = bar'),
    },
    { name: 'both, for a value', ...source(IMPORT, LINK, 'export function foo() {}') },
    {
      name: 'both, for a type in a directory of the source',
      filename: 'libs/x/src/types/foo.ts',
      code: lines(IMPORT.replace('../', '../../'), LINK, 'export type foo = 1'),
    },
    {
      name: 'both, for a declaration that is exported later',
      ...source(IMPORT, LINK, 'const foo = 1', 'export { foo }'),
    },
    {
      name: 'an import of the example with its file extension',
      ...source(IMPORT.replace('.example', '.example.ts'), LINK, 'export const foo = 1'),
    },
    {
      name: 'the link at the end of a longer TSDoc',
      ...source(IMPORT, '/**', ' * One.', ' *', ' * @see {@link example}', ' */', 'export const foo = 1'),
    },
    { name: 'a link in a line comment', ...source('// @see {@link example}', 'export const foo = 1') },
    { name: 'a link in the middle of a line', ...source('/** One, {@link example}. */', 'export const foo = 1') },
    {
      name: 'an example that imports what it shows and packages',
      ...exampleFile("import { foo } from '../src/foo'", "import { bar } from 'pkg'", "import fs from 'node:fs'"),
    },
    { name: 'an example of a type', ...exampleFile("import type { foo } from '../src/types/foo'") },
    {
      name: 'a file in the directory of the examples that is no example file',
      filename: 'libs/x/examples/helper.ts',
      code: "import { bar } from './bar'",
    },
    {
      name: 'a file in neither directory',
      filename: 'libs/x/tests/foo.ts',
      code: lines(LINK, 'export const foo = 1'),
    },
    {
      name: 'the directories and the prefix of the options',
      filename: 'libs/x/lib/foo.ts',
      code: lines("import type * as example from '../demos/foo.demo'", LINK, 'export const foo = 1'),
      options: [{ source: 'lib', examples: 'demos', prefix: 'demo' }],
    },
  ],

  invalid: [
    {
      name: 'the import without the link',
      ...source(IMPORT, 'export const foo = 1'),
      errors: [{ messageId: 'no-link', line: 1 }],
    },
    { name: 'the link without the import', ...source(LINK, 'export const foo = 1'), errors: [noImport] },
    {
      name: 'the import of the example of another file',
      ...source(IMPORT.replace('foo.', 'bar.'), LINK, 'export const foo = 1'),
      errors: [otherImport],
    },
    {
      name: 'an import that is no type import',
      ...source(IMPORT.replace('type ', ''), LINK, 'export const foo = 1'),
      errors: [otherImport],
    },
    {
      name: 'an import by another name, and one of a name of the example',
      ...source(
        IMPORT.replace('as example', 'as shown'),
        IMPORT.replace('* as example', '{ example }'),
        LINK,
        'export const foo = 1'
      ),
      errors: [otherImport, { ...otherImport, line: 2 }],
    },
    {
      name: 'a link on what is not exported',
      ...source(IMPORT, LINK, 'const bar = 1', 'export const foo = 1'),
      errors: [misplacedLink],
    },
    {
      name: 'a link on an export that is not named as the file',
      ...source(IMPORT, LINK, 'export const bar = 1', 'export const foo = 1'),
      errors: [misplacedLink],
    },
    {
      name: 'a link on nothing',
      ...source(IMPORT, LINK, '', 'export const foo = 1'),
      errors: [misplacedLink],
    },
    {
      name: 'a link on a member of the export',
      ...source(IMPORT, 'export const foo = {', LINK, 'a: 1 }'),
      errors: [{ ...misplacedLink, line: 3 }],
    },
    {
      name: 'a link on a declaration named as the file that is not exported',
      ...source(IMPORT, LINK, 'const foo = 1'),
      errors: [misplacedLink],
    },
    { name: 'an example file that imports nothing', ...exampleFile('run()'), errors: [shownNotImported] },
    {
      name: 'an example file that imports what it shows by another name',
      ...exampleFile("import { foo as shown } from '../src/foo'"),
      errors: [shownNotImported],
    },
    {
      name: 'an example file that imports another name as the one it shows',
      ...exampleFile("import { bar as foo } from '../src/foo'"),
      errors: [shownNotImported],
    },
    {
      name: 'an example file that imports another file of the source',
      ...exampleFile("import { foo } from '../src/foo'", "import { bar } from '../src/bar'"),
      errors: [{ ...otherFile, line: 2 }],
    },
    {
      name: 'an example file that imports one of its name from outside the source',
      ...exampleFile("import { foo } from './foo'"),
      errors: [shownNotImported, otherFile],
    },
    {
      name: 'a link in the directory of the options',
      filename: 'libs/x/lib/foo.ts',
      code: lines(LINK, 'export const foo = 1'),
      options: [{ source: 'lib', examples: 'demos', prefix: 'demo' }],
      errors: [{ ...noImport, data: { expected: "import type * as example from '../demos/foo.demo'" } }],
    },
    {
      name: 'an example file in the directory of the options',
      filename: 'libs/x/demos/foo.demo.ts',
      code: 'run()',
      options: [{ source: 'lib', examples: 'demos', prefix: 'demo' }],
      errors: [{ ...shownNotImported, data: { name: 'foo', source: 'lib' } }],
    },
  ],
})

vitest.describe('example-link: types', () => {
  vitest.it('should take the directories and the prefix, and have its messages', () => {
    vitest
      .expectTypeOf<NonNullable<typeof exampleLink.defaultOptions>>()
      .toEqualTypeOf<[{ source?: string; examples?: string; prefix?: string }]>()
    vitest
      .expectTypeOf<keyof typeof exampleLink.meta.messages>()
      .toEqualTypeOf<
        'no-link' | 'no-import' | 'misplaced-link' | 'other-import' | 'shown-not-imported' | 'other-file'
      >()
  })
})
