import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { maxTsdocExampleLines } from '../src/maxTsdocExampleLines'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const tsdoc = (...text: string[]) => {
  return ['/**', ...text, ' */', 'export const x = 1'].join('\n')
}
const codeOf = (length: number) => {
  return Array.from({ length }, () => {
    return ' * run()'
  })
}
const error = (length: number, max = 5) => {
  return { messageId: 'too-long', data: { max, length }, line: 1 } as const
}

new RuleTester().run('max-tsdoc-example-lines', maxTsdocExampleLines, {
  valid: [
    { name: 'no block', code: tsdoc(...codeOf(6)) },
    {
      name: 'a block of just the limit',
      code: tsdoc(' * One.', ' *', ' * ```ts', ...codeOf(5), ' * ```', ' * Two.'),
    },
    {
      name: 'two blocks of just the limit',
      code: tsdoc(' * ```', ...codeOf(5), ' * ```', ' * ```', ...codeOf(5), ' * ```'),
    },
    { name: 'a fence and its closing on one line', code: tsdoc(' * ```run()```', ...codeOf(6)) },
    { name: 'an example that the build writes, with no fence', code: tsdoc(' * @example', ...codeOf(6)) },
    {
      name: 'a comment that is no TSDoc',
      code: [
        '// ```',
        ...codeOf(6).map((line) => {
          return `//${line}`
        }),
      ].join('\n'),
    },
  ],

  invalid: [
    {
      name: 'a block over the limit, on a member',
      code: `export type A = {\n${tsdoc(' * ```ts', ...codeOf(6), ' * ```').replace('export const x = 1', 'a: 1\n}')}`,
      errors: [{ ...error(6), line: 2 }],
    },
    {
      name: 'a second block, the longest told, with an empty line in it',
      code: tsdoc(' * ```', ...codeOf(1), ' * ```', ' * ```', ...codeOf(3), ' *', ...codeOf(3), ' * ```'),
      errors: [error(7)],
    },
    {
      name: 'a block in an example, and by more marks around another',
      code: tsdoc(' * @example', ' * ````', ' * ```', ...codeOf(4), ' * ```', ' * ````'),
      errors: [error(6)],
    },
    {
      name: 'a block that is not closed, and one by the other fence',
      code: tsdoc(' * ~~~ts', ...codeOf(3), ' * ```', ...codeOf(3)),
      errors: [error(8)],
    },
    {
      name: 'a block over the option max',
      code: tsdoc(' * ```', ...codeOf(2), ' * ```'),
      options: [{ max: 1 }],
      errors: [error(2, 1)],
    },
  ],
})
