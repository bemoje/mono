import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readTopLevelExports } from '../../../src/repo/exports/readTopLevelExports'

// The names a module exports, each with its kind, as an object to compare
const namesOf = (code: string) => {
  return Object.fromEntries(readTopLevelExports(code).names)
}

describe(readTopLevelExports.name, () => {
  it('should read each value a declaration exports', () => {
    const code = [
      'export function fn(): void {}',
      'export class Cls {}',
      'export enum En { A }',
      'export namespace Ns { export const x = 1 }',
      'export import Alias = Ns.x',
      'export declare const declared: number',
      'export let one = 1, two = 2',
    ].join('\n')
    expect(namesOf(code)).toEqual({
      fn: 'value',
      Cls: 'value',
      En: 'value',
      Ns: 'value',
      Alias: 'value',
      declared: 'value',
      one: 'value',
      two: 'value',
    })
  })

  it('should read each name of a destructuring, at any depth, and skip a hole', () => {
    expect(namesOf('export const { a, b: [c, , d], ...e } = source')).toEqual({
      a: 'value',
      c: 'value',
      d: 'value',
      e: 'value',
    })
  })

  it('should read an interface and a type alias as types', () => {
    expect(namesOf('export interface I {}\nexport type T = 1')).toEqual({ I: 'type', T: 'type' })
  })

  it('should count a name once, as a value when any declaration of it is one', () => {
    const overloads =
      'export function f(a: string): void\nexport function f(a: number): void\nexport function f() {}'
    expect(namesOf(overloads)).toEqual({ f: 'value' })
    expect(namesOf('export type Foo = 1\nexport const Foo = 1')).toEqual({ Foo: 'value' })
    expect(namesOf('export const Foo = 1\nexport interface Foo {}')).toEqual({ Foo: 'value' })
  })

  it('should read the names of an export list as values, and those marked type as types', () => {
    expect(namesOf("export { a, b as c } from './x'")).toEqual({ a: 'value', c: 'value' })
    expect(namesOf('const a = 1\nconst b = 1\nexport { a, b as c }')).toEqual({ a: 'value', c: 'value' })
    expect(namesOf("export type { A } from './x'\nexport { type B, d } from './y'")).toEqual({
      A: 'type',
      B: 'type',
      d: 'value',
    })
    expect(namesOf("export * as ns from './x'\nexport type * as types from './y'")).toEqual({
      ns: 'value',
      types: 'type',
    })
  })

  it('should tell a default export apart from the names, with the name of the module it is of', () => {
    const cases: [string, string | undefined][] = [
      ['const foo = 1\nexport default foo', 'foo'],
      ['const foo = 1\nexport { foo as default }', 'foo'],
      ['export default function foo() {}', 'foo'],
      ['export default interface Foo {}', 'Foo'],
      ['export default 1', undefined],
      ['const foo = 1\nexport = foo', undefined],
      ['export default function () {}', undefined],
      ["export { default } from './x'", undefined],
      ["export { foo as default } from './x'", undefined],
      ["export * as default from './x'", undefined],
    ]
    for (const [code, defaultOf] of cases) {
      expect(readTopLevelExports(code), code).toEqual({
        names: new Map(),
        hasDefault: true,
        defaultOf,
        hasExportStar: false,
      })
    }
  })

  it('should keep the name of a default export that is of a name the module also exports', () => {
    expect(readTopLevelExports('export function foo() {}\nexport default foo')).toEqual({
      names: new Map([['foo', 'value']]),
      hasDefault: true,
      defaultOf: 'foo',
      hasExportStar: false,
    })
  })

  it('should tell an export * from apart from the names', () => {
    for (const code of ["export * from './x'", "export type * from './x'"]) {
      expect(readTopLevelExports(code), code).toEqual({ names: new Map(), hasDefault: false, hasExportStar: true })
    }
  })

  it('should read nothing of what is not exported, and of a function or class without a name', () => {
    const code = [
      "import { a } from './a'",
      'const b = 1',
      'function c() {}',
      'interface D {}',
      'console.log(a, b, c)',
      'export function () {}',
      'export class {}',
    ].join('\n')
    expect(readTopLevelExports(code)).toEqual({ names: new Map(), hasDefault: false, hasExportStar: false })
  })
})
