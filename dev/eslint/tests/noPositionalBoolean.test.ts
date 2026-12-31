import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { noPositionalBoolean } from '../src/noPositionalBoolean'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const ruleTester = new RuleTester()

const positional = (name: string) => {
  return { messageId: 'positional', data: { name } } as const
}

ruleTester.run('no-positional-boolean', noPositionalBoolean, {
  valid: [
    { name: 'the only parameter', code: `function f(a: boolean) {}\nconst g = (a = true) => a` },
    { name: 'the only one beside this', code: `function f(this: Window, a: boolean) {}` },
    { name: 'a setter', code: `class A { set on(value: boolean) {} }` },
    { name: 'in an object', code: `function f(a: string, { b }: { b: boolean }) {}` },
    { name: 'in an object with a default', code: `function f(a: string, { b = false }: { b?: boolean } = {}) {}` },
    { name: 'no boolean', code: `function f(a: string, b?: number, c = 'x', ...d: boolean[]) {}` },
    { name: 'a value that may be a boolean', code: `function f(a: string, b: string | boolean) {}` },
    { name: 'a method marked override', code: `class A extends B { override f(a: string, b: boolean) {} }` },
    { name: 'a signature with no body', code: `type F = (a: string, b: boolean) => void` },
    {
      name: 'what has no body',
      code: `declare function f(a: string, b: boolean): void\ninterface A { f(a: string, b: boolean): void }`,
    },
  ],

  invalid: [
    {
      name: 'typed boolean',
      code: `function f(a: string, b: boolean) {}`,
      errors: [{ ...positional('b'), line: 1, column: 23 }],
    },
    {
      name: 'optional, or nothing',
      code: `function f(a: string, b?: boolean, c: boolean | undefined = x, d: null | boolean) {}`,
      errors: [positional('b'), positional('c'), positional('d')],
    },
    {
      name: 'a default of true or false',
      code: `const f = (a = true, b: unknown = false) => a`,
      errors: [positional('a'), positional('b')],
    },
    {
      name: 'a method, a constructor and a property that is a parameter',
      code: `class A { constructor(a: string, private readonly b = false) {}\nrun(a: string, c: boolean) {} }`,
      errors: [positional('b'), positional('c')],
    },
    {
      name: 'a function expression',
      code: `const a = { f: function (a: number, b: boolean) {} }`,
      errors: [positional('b')],
    },
    {
      name: 'a pattern with a boolean default',
      code: `function f(a: string, [b]: boolean = true) {}`,
      errors: [positional('[b]: boolean')],
    },
  ],
})
