import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { noDataInterface } from '../src/noDataInterface'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const ruleTester = new RuleTester()

const data = (name: string) => {
  return { messageId: 'data', data: { name } } as const
}

const lines = (...text: string[]) => {
  return text.join('\n')
}

ruleTester.run('no-data-interface', noDataInterface, {
  valid: [
    { name: 'a method', code: `interface A { run(): void }` },
    { name: 'an optional method', code: `interface A { run?(): void }` },
    { name: 'a call signature', code: `interface A { (value: string): void }` },
    { name: 'a construct signature', code: `interface A { new (value: string): object }` },
    { name: 'a property typed as a function', code: `interface A { run: () => void }` },
    { name: 'a property typed as a constructor', code: `interface A { make: new () => object }` },
    { name: 'a callback that may be left out', code: `interface A { onDone?: (() => void) | undefined }` },
    { name: 'an index signature of functions', code: `interface A { [name: string]: () => void }` },
    { name: 'data beside a method', code: `interface A { name: string\nrun(): void }` },
    {
      name: 'implemented by a class of the file',
      code: `interface A { name: string }\nclass B implements A { name = '' }`,
    },
    { name: 'merged with a class', code: `import type { B } from 'b'\ninterface A extends B {}\nclass A {}` },
    { name: 'added to the global scope', code: `declare global { interface Window { name: string } }` },
    { name: 'added to another module', code: `declare module 'b' { interface B { name: string } }` },
    { name: 'a type', code: `type A = { name: string }` },
  ],

  invalid: [
    {
      name: 'data',
      code: `interface A { name: string }`,
      errors: [{ ...data('A'), line: 1, column: 11 }],
      output: `type A = { name: string }`,
    },
    {
      name: 'exported, with type parameters',
      code: lines(`export interface A<T = string> {`, `  values: T[]`, `}`),
      errors: [data('A')],
      output: lines(`export type A<T = string> = {`, `  values: T[]`, `}`),
    },
    { name: 'empty', code: `interface A {}`, errors: [data('A')], output: `type A = {}` },
    { name: 'declared', code: `declare interface A {}`, errors: [data('A')], output: `declare type A = {}` },
    {
      name: 'an index signature of data',
      code: `interface A { [name: string]: string }`,
      errors: [data('A')],
      output: `type A = { [name: string]: string }`,
    },
    {
      name: 'named in what another class implements',
      code: `interface A {}\ninterface B { run(): void }\nclass C implements B { run() {} }`,
      errors: [data('A')],
      output: `type A = {}\ninterface B { run(): void }\nclass C implements B { run() {} }`,
    },
    {
      name: 'the same name as a constant',
      code: `const A = 1\ninterface A {}`,
      errors: [data('A')],
      output: `const A = 1\ntype A = {}`,
    },
    {
      name: 'one that extends: not fixed',
      code: `interface A extends B { name: string }`,
      errors: [data('A')],
      output: null,
    },
    {
      name: 'declared twice: not fixed',
      code: `interface A { a: string }\ninterface A { b: string }`,
      errors: [data('A'), data('A')],
      output: null,
    },
    {
      name: 'one that names itself by `this`: not fixed',
      code: `interface A { next: this }`,
      errors: [data('A')],
      output: null,
    },
    {
      name: 'one with code after it on its line: not fixed',
      code: `interface A { a: string } const a = 1`,
      errors: [data('A')],
      output: null,
    },
    {
      name: 'in a namespace: not fixed',
      code: `namespace N { export interface A {} }`,
      errors: [data('A')],
      output: null,
    },
    {
      name: 'the default export: not fixed',
      code: `export default interface A {}`,
      errors: [data('A')],
      output: null,
    },
  ],
})
