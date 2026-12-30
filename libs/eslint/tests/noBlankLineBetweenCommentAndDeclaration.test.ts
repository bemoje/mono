import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { noBlankLineBetweenCommentAndDeclaration } from '../src/noBlankLineBetweenCommentAndDeclaration'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const ruleTester = new RuleTester()

ruleTester.run('no-blank-line-between-comment-and-declaration', noBlankLineBetweenCommentAndDeclaration, {
  valid: [
    { name: 'no comments in program', code: `export const a = 1` },
    { name: 'single line block comment', code: `/* single line block comment */\nexport const a = 1` },
    {
      name: 'block comment at end of file',
      code: [`export const a = 1`, `/**`, ` * Trailing block comment`, ` */`].join('\n'),
    },
    {
      name: 'block comment directly before next token (no gap)',
      code: [`/**`, ` * Blah`, ` */`, `export const a = 1`].join('\n'),
    },
    {
      name: 'export function declaration',
      code: [
        `/**`, //
        ` * Blah`,
        ` */`,
        `export function func() {`,
        `  //`,
        `}`,
      ].join('\n'), //
    },
    {
      name: 'function declaration',
      code: [
        `/**`, //
        ` * Blah`,
        ` */`,
        `function func() {`,
        `  //`,
        `}`,
      ].join('\n'), //
    },
    {
      name: 'const declaration',
      code: [
        `/**`, //
        ` * Blah`,
        ` */`,
        `export const thing = 4`,
      ].join('\n'), //
    },
    {
      name: 'class method declaration',
      code: [
        `class A {`,
        `  /**`, //
        `   * Method`,
        `   */`,
        `  method() {`,
        `    // Do something`,
        `  }`,
        `}`,
      ].join('\n'), //
    },
    {
      name: 'with line comment between',
      code: [
        `/**`, //
        ` * Blah`,
        ` */`,
        `// line comment`,
        `export const thing = 4`,
      ].join('\n'), //
    },
    {
      name: 'a file header, a blank line, then the doc comment of the first declaration',
      code: [
        `/**`, //
        ` * What this file is for.`,
        ` */`,
        ``,
        `/**`,
        ` * What thing is.`,
        ` */`,
        `export const thing = 4`,
      ].join('\n'),
    },
    {
      name: 'a file header, a blank line, then a one-line block comment before the code',
      code: [
        `/**`, //
        ` * What this file is for.`,
        ` */`,
        ``,
        `/* A note in a one-line block comment */`,
        `export const thing = 4`,
      ].join('\n'),
    },
    {
      name: 'a file header, a blank line, line comments, a blank line, then the code',
      code: [
        `/**`, //
        ` * What this file is for.`,
        ` */`,
        ``,
        `// A note of its own`,
        `// over two lines`,
        ``,
        `export const thing = 4`,
      ].join('\n'),
    },
    {
      name: 'a plain block comment, a line comment and a doc comment after each other',
      code: [
        `/*`, //
        ` * A license.`,
        ` */`,
        ``,
        `// A note of its own`,
        ``,
        `/**`,
        ` * What thing is.`,
        ` */`,
        `export const thing = 4`,
      ].join('\n'),
    },
    {
      name: 'a block comment that is not the file header, a blank line, then a line comment before the code',
      code: [
        `export const before = 0`,
        ``,
        `/*`,
        ` * A note about this part of the file.`,
        ` */`,
        ``,
        `// A note of its own`,
        `export const thing = 4`,
      ].join('\n'),
    },
    {
      name: 'a file header, a blank line, then the code: the header is about the file and keeps its blank line',
      code: [`/**`, ` * What this file is for.`, ` */`, ``, `export const thing = 4`].join('\n'),
    },
    {
      name: 'a file header after a shebang line keeps its blank line',
      code: [`#!/usr/bin/env node`, `/**`, ` * What this file is for.`, ` */`, ``, `export const thing = 4`].join(
        '\n'
      ),
    },
    {
      name: 'a file header after blank lines keeps its blank line',
      code: [``, ``, `/**`, ` * What this file is for.`, ` */`, ``, `export const thing = 4`].join('\n'),
    },
  ],

  invalid: [
    {
      name: 'export function declaration',
      code: [
        `export const before = 0`,
        ``,
        `/**`, //
        ` * Blah`,
        ` */`,
        ``,
        `export function func() {`,
        `  //`,
        `}`,
      ].join('\n'), //
      errors: [{ messageId: 'no-blank-line-between-comment-and-declaration' }], //
      output: [
        `export const before = 0`,
        ``,
        `/**`, //
        ` * Blah`,
        ` */`,
        `export function func() {`,
        `  //`,
        `}`,
      ].join('\n'), //
    },
    {
      name: 'function declaration',
      code: [
        `export const before = 0`,
        ``,
        `/**`, //
        ` * Blah`,
        ` */`,
        ``,
        `function func() {`,
        `  //`,
        `}`,
      ].join('\n'), //
      errors: [{ messageId: 'no-blank-line-between-comment-and-declaration' }], //
      output: [
        `export const before = 0`,
        ``,
        `/**`, //
        ` * Blah`,
        ` */`,
        `function func() {`,
        `  //`,
        `}`,
      ].join('\n'), //
    },
    {
      name: 'const declaration',
      code: [
        `export const before = 0`,
        ``,
        `/**`, //
        ` * Blah`,
        ` */`,
        ``,
        `export const thing = 4`,
      ].join('\n'), //
      errors: [{ messageId: 'no-blank-line-between-comment-and-declaration' }], //
      output: [
        `export const before = 0`,
        ``,
        `/**`, //
        ` * Blah`,
        ` */`,
        `export const thing = 4`,
      ].join('\n'), //
    },
    {
      name: 'class method declaration',
      code: [
        `class A {`,
        `  /**`, //
        `   * Method`,
        `   */`,
        ``,
        `  method() {`,
        `    // Do something`,
        `  }`,
        ``,
        `  /**`, //
        `   * Method2`,
        `   */`,
        ``,
        ``,
        ``,
        `  method2() {`,
        `    // Do something`,
        `  }`,
        `}`,
      ].join('\n'), //
      errors: [
        { messageId: 'no-blank-line-between-comment-and-declaration' },
        { messageId: 'no-blank-line-between-comment-and-declaration' },
      ], //
      output: [
        `class A {`,
        `  /**`, //
        `   * Method`,
        `   */`,
        `  method() {`,
        `    // Do something`,
        `  }`,
        ``,
        `  /**`, //
        `   * Method2`,
        `   */`,
        `  method2() {`,
        `    // Do something`,
        `  }`,
        `}`,
      ].join('\n'), //
    },
    {
      name: 'only the comment right before the code is judged: the blank line after the file header stays',
      code: [
        `/**`, //
        ` * What this file is for.`,
        ` */`,
        ``,
        `/**`,
        ` * What thing is.`,
        ` */`,
        ``,
        `export const thing = 4`,
      ].join('\n'),
      errors: [{ messageId: 'no-blank-line-between-comment-and-declaration', line: 7 }],
      output: [
        `/**`, //
        ` * What this file is for.`,
        ` */`,
        ``,
        `/**`,
        ` * What thing is.`,
        ` */`,
        `export const thing = 4`,
      ].join('\n'),
    },
    {
      name: 'the error is reported where the gap is, not at the top of the file',
      code: [
        `export const first = 1`, //
        ``,
        `/**`,
        ` * What second is.`,
        ` */`,
        ``,
        `export const second = 2`,
      ].join('\n'),
      errors: [{ messageId: 'no-blank-line-between-comment-and-declaration', line: 5 }],
      output: [
        `export const first = 1`, //
        ``,
        `/**`,
        ` * What second is.`,
        ` */`,
        `export const second = 2`,
      ].join('\n'),
    },
    {
      name: 'Windows line endings',
      code: [`export const before = 0`, ``, `/**`, ` * Blah`, ` */`, ``, `export const thing = 4`].join('\r\n'),
      errors: [{ messageId: 'no-blank-line-between-comment-and-declaration' }],
      output: [`export const before = 0`, ``, `/**`, ` * Blah`, ` */`, `export const thing = 4`].join('\r\n'),
    },
    {
      name: 'a blank line that holds spaces',
      code: [`class A {`, `  /**`, `   * Method`, `   */`, `  `, `  method() {}`, `}`].join('\n'),
      errors: [{ messageId: 'no-blank-line-between-comment-and-declaration' }],
      output: [`class A {`, `  /**`, `   * Method`, `   */`, `  method() {}`, `}`].join('\n'),
    },
  ],
})
