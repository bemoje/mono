import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { oneNamedExport } from '../src/oneNamedExport'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const ruleTester = new RuleTester()

const DEFAULT_EXPORT = { messageId: 'default-export' } as const
const secondName = (name: string, kept: string) => {
  return { messageId: 'second-name', data: { name, kept } } as const
}

// The counting of names, apart from the name of the file
const namesOnly = <T extends object>(test: T) => {
  return { ...test, options: [{ matchFilename: false }] as const }
}

ruleTester.run('one-named-export', oneNamedExport, {
  valid: [
    // One name
    { code: `export function foo() {}` },
    { code: `export const foo = 1` },
    { code: `const foo = 1; export { foo }` },
    { code: `export { foo } from './foo'` },
    { code: `export { bar as foo } from './foo'` },
    { code: `export class Foo {}` },
    { code: `export interface Foo {}` },
    { code: `export type Foo = string` },
    { code: `export enum Foo { A }` },
    { code: `export namespace Foo { export const a = 1; export const b = 2 }` },
    { code: `export namespace Foo.Bar { export const a = 1 }` },
    { code: `import * as x from './x'; export import Foo = x.Foo` },
    { code: `export * as foo from './foo'` },
    // The parameters of a function and the name of a class inside it are not exported
    { code: `export function foo(a: number, b: number) { return a + b }` },
    { code: `export class Foo { bar(a: number) { return a } }` },
    // One name, more than once
    {
      code: `export function foo(a: string): string; export function foo(a: number): number; export function foo(a: any) { return a }`,
    },
    { code: `export const Foo = 1; export type Foo = typeof Foo` },
    { code: `export class Foo {}; export interface Foo { a: 1 }` },
    { code: `export const Foo = 1; export namespace Foo { export const a = 1 }` },
    // Not counted
    { code: `export * from './a'; export * from './b'` },
    { code: `export function foo() {}; export * from './a'` },
    { code: `` },
    { code: `const a = 1` },
    // The default export is the named export
    { code: `export function foo() {}; export default foo` },
    { code: `function foo() {}; export { foo }; export { foo as default }` },
    { code: `export function foo() {}; export { foo as 'default' }` },
    { code: `export default function foo() {}; export { foo }` },
    { code: `export default class Foo {}; export { Foo }` },
  ].map(namesOnly),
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
    // With the option false, the first name stays, whatever the file is named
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
  ].map(namesOnly),
})

// By default, the one name is the name of the file
ruleTester.run('one-named-export, matchFilename', oneNamedExport, {
  valid: [
    { code: `export function foo() {}`, filename: 'foo.ts' },
    { code: `export function foo() {}`, filename: 'src/foo.test.ts' },
    { code: `export type Foo = 1`, filename: '/a/src/types/Foo.ts' },
    { code: `export * from './a'`, filename: 'index.ts' },
    { code: ``, filename: 'foo.ts' },
  ],
  invalid: [
    {
      code: `export function bar() {}`,
      filename: 'foo.ts',
      errors: [{ messageId: 'not-the-file-name', data: { filename: 'foo', name: 'bar' } }],
    },
    {
      code: `export function Foo() {}`,
      filename: 'foo.ts',
      errors: [{ messageId: 'not-the-file-name', data: { filename: 'foo', name: 'Foo' } }],
    },
    // The name of the file stays, wherever it is
    {
      code: `export type FooOptions = {}; export function foo() {}`,
      filename: 'foo.ts',
      errors: [secondName('FooOptions', 'foo')],
    },
    {
      code: `export type FooOptions = {}; export function bar() {}`,
      filename: 'foo.ts',
      errors: [
        { messageId: 'not-the-file-name', data: { filename: 'foo', name: 'FooOptions' } },
        secondName('bar', 'FooOptions'),
      ],
    },
    {
      code: `export default function () {}`,
      filename: 'foo.ts',
      errors: [{ ...DEFAULT_EXPORT, line: 1, column: 1 }],
    },
  ],
})
