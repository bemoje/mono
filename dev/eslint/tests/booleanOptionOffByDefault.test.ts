import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { booleanOptionOffByDefault } from '../src/booleanOptionOffByDefault'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const ruleTester = new RuleTester()

const required = (name: string) => {
  return { messageId: 'required', data: { name } } as const
}

const onByDefault = (name: string) => {
  return { messageId: 'onByDefault', data: { name } } as const
}

ruleTester.run('boolean-option-off-by-default', booleanOptionOffByDefault, {
  valid: [
    { name: 'optional', code: `interface WalkOptions { a?: boolean }\ntype Settings = { b?: boolean }` },
    { name: 'a type of another name', code: `interface Stats { a: boolean }\ntype OptionsOfA = { b: boolean }` },
    { name: 'no boolean', code: `interface AOptions { a: string | boolean; b: true; c(): boolean }` },
    { name: 'a nested object', code: `interface AOptions { a?: { b: boolean } }` },
    { name: 'the type of a parameter', code: `function f({ a }: { a: boolean }, b: { c: boolean }) {}` },
    { name: 'a default of false', code: `function f({ a = false }) {}\nconst { b = false, c = 1 } = x` },
    { name: 'a default of true that is no property', code: `const f = (a = true) => a\nconst [b = true] = x` },
  ],

  invalid: [
    {
      name: 'an interface',
      code: `interface WalkOptions { a: boolean; b: boolean | undefined }`,
      errors: [{ ...required('a'), line: 1, column: 25 }, required('b')],
    },
    {
      name: 'a type alias and its parts',
      code: `type AOptions = Readonly<{ a: boolean }> & ({ b: boolean } | { c: boolean })\ntype Settings = { 'd-e': boolean }`,
      errors: [required('a'), required('b'), required('c'), required(`'d-e'`)],
    },
    {
      name: 'a default of true of a parameter',
      code: `function f({ a = true, b: c = true }) {}\nconst g = ({ d: { e = true } }) => e`,
      errors: [onByDefault('a'), onByDefault('c'), onByDefault('e')],
    },
    {
      name: 'a default of true of a variable',
      code: `const { a = true } = x`,
      errors: [{ ...onByDefault('a'), line: 1, column: 13 }],
    },
  ],
})
