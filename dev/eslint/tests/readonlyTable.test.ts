import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { readonlyTable } from '../src/readonlyTable'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const ruleTester = new RuleTester()

const mutable = (name: string) => {
  return { messageId: 'mutable', data: { name } } as const
}

ruleTester.run('readonly-table', readonlyTable, {
  valid: [
    { name: 'as const', code: `const LEVELS = ['a'] as const` },
    { name: 'an object as const', code: `export const BY_KIND = { a: 1 } as const` },
    { name: 'as const before satisfies', code: `const A = ['a'] as const satisfies readonly string[]` },
    { name: 'a readonly type', code: `const A: readonly string[] = ['a']` },
    { name: 'a Readonly type', code: `const A: Readonly<Record<string, number>> = {}` },
    { name: 'a ReadonlyArray type', code: `const A: ReadonlyArray<string> = []` },
    { name: 'a ReadonlyMap type', code: `const A: ReadonlyMap<string, number> = {} as never` },
    { name: 'a ReadonlySet type', code: `const A: ReadonlySet<string> = {} as never` },
    { name: 'a union of readonly types', code: `const A: readonly string[] | Readonly<object> = []` },
    { name: 'said to be readonly', code: `const A = ['a'] as readonly string[]` },
    { name: 'no constant name', code: `const levels = ['a']\nconst Levels = ['a']` },
    { name: 'not a const', code: `let A = ['a']` },
    { name: 'not a literal', code: `const A = new Set(['a'])\nconst B = make()\nconst C = 'c'` },
    { name: 'inside a function', code: `function f() { const A = ['a'] }` },
    { name: 'inside a block of the file', code: `if (x) { const A = ['a'] }` },
    { name: 'declared only', code: `declare const A: string[]` },
  ],

  invalid: [
    { name: 'an array', code: `const LEVELS = ['a']`, errors: [{ ...mutable('LEVELS'), line: 1, column: 7 }] },
    { name: 'an object', code: `const BY_KIND = { a: 1 }`, errors: [mutable('BY_KIND')] },
    { name: 'exported', code: `export const A = []`, errors: [mutable('A')] },
    { name: 'only satisfies', code: `const A = ['a'] satisfies string[]`, errors: [mutable('A')] },
    {
      name: 'satisfies a readonly type',
      code: `const A = ['a'] satisfies readonly string[]`,
      errors: [mutable('A')],
    },
    { name: 'a type that may be changed', code: `const A: string[] = ['a']`, errors: [mutable('A')] },
    { name: 'a named type', code: `const A: Table = {}`, errors: [mutable('A')] },
    { name: 'a type over as const', code: `const A: Table = {} as const`, errors: [mutable('A')] },
    { name: 'said to be of a mutable type', code: `const A = [] as string[]`, errors: [mutable('A')] },
    {
      name: 'one member that may be changed',
      code: `const A: readonly string[] | string[] = []`,
      errors: [mutable('A')],
    },
  ],
})
