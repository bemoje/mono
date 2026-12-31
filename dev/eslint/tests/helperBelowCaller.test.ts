import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { helperBelowCaller } from '../src/helperBelowCaller'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const ruleTester = new RuleTester({ linterOptions: { reportUnusedDisableDirectives: false } })

const above = (name: string, caller: string) => {
  return { messageId: 'above-caller', data: { name, caller } } as const
}

const lines = (...text: string[]) => {
  return text.join('\n')
}

ruleTester.run('helper-below-caller', helperBelowCaller, {
  valid: [
    { name: 'below its caller', code: `export function main() { help() }\nfunction help() {}` },
    { name: 'one caller above it', code: `function a() { help() }\nfunction help() {}\nfunction b() { help() }` },
    { name: 'exported', code: `export function help() {}\nexport function main() { help() }` },
    {
      name: 'exported further down',
      code: `function help() {}\nexport function main() { help() }\nexport { help }`,
    },
    {
      name: 'the default export',
      code: `function help() {}\nexport function main() { help() }\nexport default help`,
    },
    {
      name: 'a constant made by it',
      code: `function make() {}\nconst TABLE = make()\nfunction main() { make() }`,
    },
    { name: 'used by a statement of the file', code: `function help() {}\ndescribe('a', () => { help() })` },
    {
      name: 'a constant made by it, that calls it later too',
      code: `function make() {}\nconst store = create(make(), () => { make() })`,
    },
    { name: 'used by nothing', code: `function help() {}\nexport function main() {}` },
    { name: 'only calls itself', code: `function help() { help() }\nexport function main() {}` },
    { name: 'helpers that only call each other', code: `function a() { b() }\nfunction b() { a() }` },
    { name: 'used as a type', code: `function help() {}\nexport function main(a: typeof help) {}` },
    { name: 'a const', code: `const help = () => {}\nexport function main() { help() }` },
    { name: 'inside a function', code: `export function main() { function help() {}\nhelp() }` },
    {
      name: 'a function declared ambient',
      code: `declare function help(): void\nexport function main() { help() }`,
    },
  ],

  invalid: [
    {
      name: 'above the only function that calls it',
      code: lines(`function help() {}`, ``, `export function main() {`, `  help()`, `}`, ``),
      errors: [{ ...above('help', 'main'), line: 1, column: 10 }],
      output: lines(`export function main() {`, `  help()`, `}`, ``, `function help() {}`, ``),
    },
    {
      name: 'above a class and a const that hold its callers',
      code: lines(`function help() {}`, `class A { run() { help() } }`, `const b = () => help()`),
      errors: [above('help', 'A')],
      output: lines(`class A { run() { help() } }`, ``, `function help() {}`, `const b = () => help()`),
    },
    {
      name: 'above a constant that calls it in a function inside it, as a table of handlers',
      code: lines(`function help() {}`, `const TABLE = { get: () => help() } as const`, `run(TABLE)`),
      errors: [above('help', 'TABLE')],
      output: lines(`const TABLE = { get: () => help() } as const`, ``, `function help() {}`, `run(TABLE)`),
    },
    {
      name: 'above an exported constant that calls it in a function inside it, as a store',
      code: lines(
        `function help() {}`,
        `const LIMIT = 1`,
        `export const store = create({ run() { help(LIMIT) } })`,
        `store.run()`
      ),
      errors: [above('help', 'store')],
      output: lines(
        `const LIMIT = 1`,
        `export const store = create({ run() { help(LIMIT) } })`,
        ``,
        `function help() {}`,
        `store.run()`
      ),
    },
    {
      name: 'after its first caller, in the order that one calls them',
      code: lines(`function second() {}`, `function first() {}`, `export function main() { first()\nsecond() }`),
      errors: [above('second', 'main'), above('first', 'main')],
      output: lines(
        `export function main() { first()\nsecond() }`,
        ``,
        `function first() {}`,
        ``,
        `function second() {}`
      ),
    },
    {
      name: 'a helper of a helper that moves follows it',
      code: lines(`function inner() {}`, `function outer() { inner() }`, `export function main() { outer() }`),
      errors: [above('inner', 'outer'), above('outer', 'main')],
      output: lines(
        `export function main() { outer() }`,
        ``,
        `function outer() { inner() }`,
        ``,
        `function inner() {}`
      ),
    },
    {
      name: 'a helper that would be above its caller once that one moves',
      code: lines(`function outer() { inner() }`, `function inner() {}`, `export function main() { outer() }`),
      errors: [above('outer', 'main')],
      output: lines(
        `export function main() { outer() }`,
        ``,
        `function outer() { inner() }`,
        `function inner() {}`
      ),
    },
    {
      name: 'helpers that call each other',
      code: lines(`function a() { b() }`, `function b() { a() }`, `export function main() { a() }`),
      errors: [above('a', 'b')],
      output: lines(`export function main() { a() }`, ``, `function a() { b() }`, `function b() { a() }`),
    },
    {
      name: 'the comments of a helper move with it',
      code: lines(
        `import x from 'x'`,
        ``,
        `// What it does`,
        `// and why`,
        `function help() {} // and after`,
        ``,
        `export function main() { help() }`
      ),
      errors: [above('help', 'main')],
      output: lines(
        `import x from 'x'`,
        ``,
        `export function main() { help() }`,
        ``,
        `// What it does`,
        `// and why`,
        `function help() {} // and after`
      ),
    },
    ...[
      '#!/usr/bin/env node',
      '/// <reference types="node" />',
      '// @ts-nocheck',
      '/* eslint-disable no-var */',
    ].map((top) => {
      return {
        name: `what holds for the file stays at its top: ${top}`,
        code: lines(top, `function help() {}`, `export function main() { help() }`),
        errors: [above('help', 'main')],
        output: lines(top, `export function main() { help() }`, ``, `function help() {}`),
      }
    }),
    {
      name: 'a directive for the line below moves with it',
      code: lines(`// eslint-disable-next-line no-var`, `function help() {}`, `export function main() { help() }`),
      errors: [above('help', 'main')],
      output: lines(
        `export function main() { help() }`,
        ``,
        `// eslint-disable-next-line no-var`,
        `function help() {}`
      ),
    },
    {
      name: 'the overloads of a helper move with it',
      code: lines(
        `function help(a: string): void`,
        `function help(a: number): void`,
        `function help(a: unknown) {}`,
        `export function main() { help(1) }`
      ),
      errors: [above('help', 'main')],
      output: lines(
        `export function main() { help(1) }`,
        ``,
        `function help(a: string): void`,
        `function help(a: number): void`,
        `function help(a: unknown) {}`
      ),
    },
    {
      name: 'what stays keeps its place and the space around it',
      code: lines(`const A = 1`, `const B = 2`, `function help() {}`, `function main() { help() }`, `main()`),
      errors: [above('help', 'main')],
      output: lines(
        `const A = 1`,
        `const B = 2`,
        `function main() { help() }`,
        ``,
        `function help() {}`,
        `main()`
      ),
    },
    {
      name: 'Windows line endings',
      code: `function help() {}\r\nexport function main() { help() }`,
      errors: [above('help', 'main')],
      output: `export function main() { help() }\r\n\r\nfunction help() {}`,
    },
    {
      name: 'a comment of no statement among those that move: not fixed',
      code: lines(`function help() {}`, ``, `// The steps`, ``, `export function main() { help() }`),
      errors: [above('help', 'main')],
      output: null,
    },
  ],
})
