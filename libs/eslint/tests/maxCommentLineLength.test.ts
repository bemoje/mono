import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { maxCommentLineLength } from '../src/maxCommentLineLength'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const lines = (...text: string[]) => {
  return text.join('\n')
}
const ofLength = (length: number, start = '// ') => {
  return start + 'x'.repeat(length - start.length)
}
const error = (tooLong: string, { line = 1, max = 80 } = {}) => {
  return { messageId: 'too-long', data: { max, lines: tooLong }, line } as const
}

new RuleTester({ linterOptions: { reportUnusedDisableDirectives: false } }).run(
  'max-comment-line-length',
  maxCommentLineLength,
  {
    valid: [
      { name: 'a line of just the limit', code: lines(ofLength(80), ofLength(80, 'run() // ')) },
      {
        name: 'a sign outside the basic plane counted as one character',
        code: `// ${'\u{1F600}'.repeat(77)}`,
      },
      {
        name: 'a directive',
        code: lines(
          `${ofLength(90, '// eslint-disable-next-line no-console -- ')}`,
          ofLength(90, '// @ts-expect-error ')
        ),
      },
      { name: 'a block comment', code: lines(`/** ${ofLength(90)} */`, `/* ${ofLength(90)} */`) },
      { name: 'a long line with slashes in a string', code: `const url = '${ofLength(90, 'https://')}'` },
      {
        name: 'a web address too long for a line of its own',
        code: lines(`// See ${ofLength(78, 'https://')}, there.`, `run() // ${ofLength(78, 'https://')}`),
      },
      {
        name: 'a web address too long for a line of its own at its indent',
        code: lines('{', `    // ${ofLength(74, 'https://')}`, '}'),
      },
      { name: 'the limit of the option max', code: ofLength(100), options: [{ max: 100 }] },
    ],

    invalid: [
      { name: 'a comment alone on its line', code: ofLength(81), errors: [error('line 1 (81)')] },
      { name: 'a comment after code', code: ofLength(81, 'run() // '), errors: [error('line 1 (81)')] },
      {
        name: 'a comment with no space after its slashes, with a glob, and after a template literal',
        code: lines(ofLength(81, '//'), '', ofLength(81, '// **/*.ts '), '', ofLength(81, 'run(`a`) // ')),
        errors: [error('line 1 (81)'), error('line 3 (81)', { line: 3 }), error('line 5 (81)', { line: 5 })],
      },
      {
        name: 'a web address that fits on a line of its own',
        code: `// See ${ofLength(77, 'https://')}`,
        errors: [error('line 1 (84)')],
      },
      {
        name: 'each long line of a comment, in one report at its first line',
        code: lines('run()', '// One', ofLength(81), '// Two', ofLength(90)),
        errors: [{ ...error('line 3 (81), line 5 (90)', { line: 2 }), endLine: 5 }],
      },
      {
        name: 'a line over the option max',
        code: ofLength(21),
        options: [{ max: 20 }],
        errors: [error('line 1 (21)', { max: 20 })],
      },
    ],
  }
)

vitest.describe('max-comment-line-length: types', () => {
  vitest.it('should take the limit, and have one message', () => {
    vitest
      .expectTypeOf<NonNullable<typeof maxCommentLineLength.defaultOptions>>()
      .toEqualTypeOf<[{ max?: number }]>()
    vitest.expectTypeOf<keyof typeof maxCommentLineLength.meta.messages>().toEqualTypeOf<'too-long'>()
  })
})
