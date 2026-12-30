import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { splitImports } from '../src/splitImports'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const ruleTester = new RuleTester()

ruleTester.run('split-imports', splitImports, {
  valid: [
    { name: 'single named import', code: `import { a } from "mod";` },
    { name: 'single default import', code: `import a from "mod";` },
    { name: 'single type import declaration', code: `import type { A } from "mod";` },
    { name: 'already split imports', code: [`import a from "mod";`, `import { b } from "mod";`].join('\n') },
  ],

  invalid: [
    {
      name: 'split named imports',
      code: `import { a, b } from "mod";`,
      errors: [{ messageId: 'split-import' }],
      output: [`import { a } from "mod";`, `import { b } from "mod";`].join('\n'),
    },
    {
      name: 'split default and named import',
      code: `import a, { b } from "mod";`,
      errors: [{ messageId: 'split-import' }],
      output: [`import a from "mod";`, `import { b } from "mod";`].join('\n'),
    },
    {
      name: 'split default and namespace import',
      code: `import a, * as ns from "mod";`,
      errors: [{ messageId: 'split-import' }],
      output: [`import a from "mod";`, `import * as ns from "mod";`].join('\n'),
    },
    {
      name: 'split type modifiers inside braces',
      code: `import { type A, B } from "mod";`,
      errors: [{ messageId: 'split-import' }],
      output: [`import type { A } from "mod";`, `import { B } from "mod";`].join('\n'),
    },
    {
      name: 'split import type declaration',
      code: `import type { A, B } from "mod";`,
      errors: [{ messageId: 'split-import' }],
      output: [`import type { A } from "mod";`, `import type { B } from "mod";`].join('\n'),
    },
    {
      name: 'a default import beside a name with a type modifier stays a default import',
      code: `import a, { type B, c } from "mod";`,
      errors: [{ messageId: 'split-import' }],
      output: [`import a from "mod";`, `import type { B } from "mod";`, `import { c } from "mod";`].join('\n'),
    },
    {
      name: 'renamed imports keep their names, with and without a type modifier',
      code: `import { a as b, type C as D } from "mod";`,
      errors: [{ messageId: 'split-import' }],
      output: [`import { a as b } from "mod";`, `import type { C as D } from "mod";`].join('\n'),
    },
    {
      name: 'an import named type keeps its name',
      code: `import { type as t, type } from "mod";`,
      errors: [{ messageId: 'split-import' }],
      output: [`import { type as t } from "mod";`, `import { type } from "mod";`].join('\n'),
    },
    {
      name: 'names over several lines',
      code: [`import {`, `  type A,`, `  b,`, `} from "mod";`].join('\n'),
      errors: [{ messageId: 'split-import' }],
      output: [`import type { A } from "mod";`, `import { b } from "mod";`].join('\n'),
    },
    {
      name: 'the quotes and a missing semicolon stay as written',
      code: `import { a, b } from 'mod'`,
      errors: [{ messageId: 'split-import' }],
      output: [`import { a } from 'mod'`, `import { b } from 'mod'`].join('\n'),
    },
    {
      name: 'import attributes stay on every declaration',
      code: `import a, { b } from "mod" with { type: "json" };`,
      errors: [{ messageId: 'split-import' }],
      output: [
        `import a from "mod" with { type: "json" };`,
        `import { b } from "mod" with { type: "json" };`,
      ].join('\n'),
    },
    {
      name: 'a comment inside the declaration is reported and not fixed, so the comment is not lost',
      code: [`import {`, `  a, // why a is needed`, `  b,`, `} from "mod";`].join('\n'),
      errors: [{ messageId: 'split-import' }],
      output: null,
    },
  ],
})
