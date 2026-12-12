import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { oneNamedExport } from '../oneNamedExport'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const ruleTester = new RuleTester()

const DEFAULT_EXPORT = { messageId: 'default-export' } as const
const secondName = (name: string, kept: string) => {
  return { messageId: 'second-name', data: { name, kept } } as const
}

ruleTester.run('one-named-export', oneNamedExport, {
  valid: [
    // One name
    `export function foo() {}`,
    `export const foo = 1`,
    `const foo = 1; export { foo }`,
    `export { foo } from './foo'`,
    `export { bar as foo } from './foo'`,
    `export class Foo {}`,
    `export interface Foo {}`,
    `export type Foo = string`,
    `export enum Foo { A }`,
    `export namespace Foo { export const a = 1; export const b = 2 }`,
    `export namespace Foo.Bar { export const a = 1 }`,
    `import * as x from './x'; export import Foo = x.Foo`,
    `export * as foo from './foo'`,
    // The parameters of a function and the name of a class inside it are not exported
    `export function foo(a: number, b: number) { return a + b }`,
    `export class Foo { bar(a: number) { return a } }`,
    // One name, more than once
    `export function foo(a: string): string; export function foo(a: number): number; export function foo(a: any) { return a }`,
    `export const Foo = 1; export type Foo = typeof Foo`,
    `export class Foo {}; export interface Foo { a: 1 }`,
    `export const Foo = 1; export namespace Foo { export const a = 1 }`,
    // Not counted
    `export * from './a'; export * from './b'`,
    `export function foo() {}; export * from './a'`,
    ``,
    `const a = 1`,
    // The default export is the named export
    `export function foo() {}; export default foo`,
    `function foo() {}; export { foo }; export { foo as default }`,
    `export function foo() {}; export { foo as 'default' }`,
    `export default function foo() {}; export { foo }`,
    `export default class Foo {}; export { Foo }`,
    // With matchFilename
    { code: `export function foo() {}`, filename: 'foo.ts', options: [{ matchFilename: true }] },
    { code: `export function foo() {}`, filename: 'src/foo.test.ts', options: [{ matchFilename: true }] },
    { code: `export type Foo = 1`, filename: '/a/src/types/Foo.ts', options: [{ matchFilename: true }] },
    { code: `export * from './a'`, filename: 'index.ts', options: [{ matchFilename: true }] },
    { code: ``, filename: 'foo.ts', options: [{ matchFilename: true }] },
  ],
  invalid: [
    {
      code: `export function foo() {}\nexport type FooOptions = {}`,
      errors: [{ ...secondName('FooOptions', 'foo'), line: 2 }],
    },
    {
      code: `export const a = 1; export const b = 2; export const c = 3`,
      errors: [secondName('b', 'a'), secondName('c', 'a')],
    },
    {
      code: `const a = 1; const b = 2; export { a, b }`,
      errors: [{ ...secondName('b', 'a'), column: 39 }],
    },
    {
      code: `export { a, b } from './x'`,
      errors: [secondName('b', 'a')],
    },
    {
      code: `export { a as b, a as c } from './x'`,
      errors: [secondName('c', 'b')],
    },
    {
      code: `export const { a, b: [c] } = { a: 1, b: [2] }`,
      errors: [secondName('c', 'a')],
    },
    {
      code: `export type A = 1; export function a() {}`,
      errors: [secondName('a', 'A')],
    },
    {
      code: `export function a() {}; export * as b from './b'`,
      errors: [secondName('b', 'a')],
    },
    // A name exported twice is reported once
    {
      code: `export const a = 1; export const b = 2; export type b = 3`,
      errors: [{ ...secondName('b', 'a'), column: 21 }],
    },
    // The default export is not a second name
    {
      code: `export function foo() {}; export function bar() {}; export default foo`,
      errors: [secondName('bar', 'foo')],
    },

    // matchFilename
    {
      code: `export function bar() {}`,
      filename: 'foo.ts',
      options: [{ matchFilename: true }],
      errors: [{ messageId: 'not-the-file-name', data: { filename: 'foo', name: 'bar' } }],
    },
    {
      code: `export function Foo() {}`,
      filename: 'foo.ts',
      options: [{ matchFilename: true }],
      errors: [{ messageId: 'not-the-file-name', data: { filename: 'foo', name: 'Foo' } }],
    },
    // The name of the file stays, wherever it is
    {
      code: `export type FooOptions = {}; export function foo() {}`,
      filename: 'foo.ts',
      options: [{ matchFilename: true }],
      errors: [secondName('FooOptions', 'foo')],
    },
    {
      code: `export type FooOptions = {}; export function bar() {}`,
      filename: 'foo.ts',
      options: [{ matchFilename: true }],
      errors: [
        { messageId: 'not-the-file-name', data: { filename: 'foo', name: 'FooOptions' } },
        secondName('bar', 'FooOptions'),
      ],
    },
    // Without the option, the first name stays
    {
      code: `export type FooOptions = {}; export function foo() {}`,
      filename: 'foo.ts',
      errors: [secondName('foo', 'FooOptions')],
    },

    // Default exports that are not the named export
    { code: `export default function () {}`, errors: [DEFAULT_EXPORT] },
    { code: `export default function foo() {}`, errors: [DEFAULT_EXPORT] },
    { code: `export default class {}`, errors: [DEFAULT_EXPORT] },
    { code: `export default class Foo {}`, errors: [DEFAULT_EXPORT] },
    { code: `export default 1`, errors: [DEFAULT_EXPORT] },
    { code: `export default { a: 1 }`, errors: [DEFAULT_EXPORT] },
    { code: `const other = 1; export default other`, errors: [DEFAULT_EXPORT] },
    { code: `export function foo() {}; const other = 1; export default other`, errors: [DEFAULT_EXPORT] },
    { code: `const other = 1; export { other as default }`, errors: [DEFAULT_EXPORT] },
    { code: `export { default } from './x'`, errors: [DEFAULT_EXPORT] },
    { code: `export { x as default } from './x'`, errors: [DEFAULT_EXPORT] },
    // From another module, even with a name of this file
    { code: `export { foo } from './x'; export { foo as default } from './x'`, errors: [DEFAULT_EXPORT] },
    {
      code: `export default function () {}`,
      filename: 'foo.ts',
      options: [{ matchFilename: true }],
      errors: [{ ...DEFAULT_EXPORT, line: 1, column: 1 }],
    },
  ],
})
