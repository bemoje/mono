import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { typedDefaultParameter } from '../src/typedDefaultParameter'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const ruleTester = new RuleTester()

const untyped = (name: string) => {
  return { messageId: 'untyped', data: { name } } as const
}

ruleTester.run('typed-default-parameter', typedDefaultParameter, {
  valid: [
    { name: 'a written type', code: `export function f(a: number = 1) {}` },
    { name: 'no default', code: `export function f(a: number, b?: string) {}` },
    { name: 'a default in a typed pattern', code: `export function f({ a = 1 }: { a?: number }) {}` },
    { name: 'not exported', code: `function f(a = 1) {}\nconst g = (a = 1) => a` },
    { name: 'inside an exported function', code: `export function f() { return (a = 1) => a }` },
    { name: 'the type of the const', code: `export const f: Handler = (a = 1) => a` },
    { name: 'a method of a class that is not exported', code: `class A { run(a = 1) {} }` },
    { name: 'a private method', code: `export class A { private run(a = 1) {} }` },
    { name: 'a protected method', code: `export class A { protected run(a = 1) {} }` },
    { name: 'a hidden method', code: `export class A { #run(a = 1) {} }` },
    { name: 'a property of a written type', code: `export class A { run: Handler = (a = 1) => a }` },
    { name: 'a callback of what an export is made by', code: `export const a = make((b = 1) => b)` },
    { name: 'a method of an object', code: `export const a = { run(b = 1) {} }` },
  ],

  invalid: [
    {
      name: 'a boolean',
      code: `export function f(a = false) {}`,
      errors: [{ ...untyped('a'), line: 1, column: 19 }],
      output: `export function f(a: boolean = false) {}`,
    },
    {
      name: 'a number, a negative one, a string and a template',
      code: "export function f(a = 1, b = -1, c = '', d = `x`) {}",
      errors: [untyped('a'), untyped('b'), untyped('c'), untyped('d')],
      output: "export function f(a: number = 1, b: number = -1, c: string = '', d: string = `x`) {}",
    },
    {
      name: 'a default whose type is not plain: not fixed',
      code: `export function f(a = now(), b = OTHER, c = null, d = -x, e = !0) {}`,
      errors: [untyped('a'), untyped('b'), untyped('c'), untyped('d'), untyped('e')],
      output: null,
    },
    {
      name: 'a pattern: not fixed',
      code: `export function f({ a } = {}) {}`,
      errors: [untyped('{ a }')],
      output: null,
    },
    {
      name: 'an exported const',
      code: `export const f = (a = 1) => a`,
      errors: [untyped('a')],
      output: `export const f = (a: number = 1) => a`,
    },
    {
      name: 'exported further down',
      code: `function f(a = 1) {}\nconst g = function (b = 1) {}\nexport { f, g }`,
      errors: [untyped('a'), untyped('b')],
      output: `function f(a: number = 1) {}\nconst g = function (b: number = 1) {}\nexport { f, g }`,
    },
    {
      name: 'the default export',
      code: `export default (a = 1) => a`,
      errors: [untyped('a')],
      output: `export default (a: number = 1) => a`,
    },
    {
      name: 'the constructor and methods of an exported class',
      code: `export class A { constructor(a = 1) {}\nstatic run(b = 1) {}\nrun = (c = 1) => c }`,
      errors: [untyped('a'), untyped('b'), untyped('c')],
      output: `export class A { constructor(a: number = 1) {}\nstatic run(b: number = 1) {}\nrun = (c: number = 1) => c }`,
    },
    {
      name: 'a parameter that is a property',
      code: `export class A { constructor(private readonly a = 1) {} }`,
      errors: [untyped('a')],
      output: `export class A { constructor(private readonly a: number = 1) {} }`,
    },
    {
      name: 'a class exported further down, and one kept in a const',
      code: `class A { run(a = 1) {} }\nexport const B = class { run(b = 1) {} }\nexport default A`,
      errors: [untyped('a'), untyped('b')],
      output: `class A { run(a: number = 1) {} }\nexport const B = class { run(b: number = 1) {} }\nexport default A`,
    },
  ],
})
