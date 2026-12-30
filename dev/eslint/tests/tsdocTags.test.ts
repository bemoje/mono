import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { tsdocTags } from '../src/tsdocTags'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const tsdoc = (...content: string[]) => {
  return [
    '/**',
    ...content.map((line) => {
      return ` * ${line}`
    }),
    ' */',
  ].join('\n')
}
const otherTag = (allowed: string) => {
  return { messageId: 'other-tag', data: { allowed }, line: 1 } as const
}
const DEFAULTS = '@default, @deprecated, @remarks, @returns, @see, @template, @throws'

new RuleTester().run('tsdoc-tags', tsdocTags, {
  valid: [
    {
      name: 'the tags allowed by default',
      code: tsdoc(
        '@default 1',
        '@deprecated One.',
        '@remarks',
        '@returns One.',
        '@see {@link example}',
        '@template T - One.',
        '@throws One.'
      ),
    },
    {
      name: 'the tags allowed by default, with only refused ones in the options',
      code: tsdoc('@returns One.'),
      options: [{ refuse: { param: 'No.' } }],
    },
    { name: 'a tag of the option allow', code: tsdoc('@since 1'), options: [{ allow: ['since'] }] },
    {
      name: 'a default, a link and an example that open with a brace',
      code: tsdoc('@default { a: 1 }', '@see {@link example}', '@example { a: 1 }'),
      options: [{ allow: ['default', 'see', 'example'] }],
    },
    { name: 'an inline tag after a tag', code: tsdoc('@returns {@link example}') },
    { name: 'a fenced block', code: tsdoc('```ts', '@dec() class A {}', '```') },
    { name: 'the middle of a line', code: tsdoc('Mail a@b.dk or @param.') },
    { name: 'a directive', code: '/** @ts-expect-error */' },
    { name: 'a comment of another kind', code: '// @param a - One.\n/* @param a - One. */' },
  ],

  invalid: [
    { name: 'a tag that is not allowed', code: tsdoc('@param a - One.'), errors: [otherTag(DEFAULTS)] },
    { name: 'a tag on the first line', code: '/** @since 1 */', errors: [otherTag(DEFAULTS)] },
    {
      name: 'a tag that the option allow leaves out',
      code: tsdoc('@returns One.'),
      options: [{ allow: ['throws', 'since'] }],
      errors: [otherTag('@throws, @since')],
    },
    {
      name: 'a tag with the reason of the option refuse',
      code: tsdoc('@param a - One.'),
      options: [{ refuse: { param: 'Write it on the parameter.' } }],
      errors: [{ messageId: 'refused-tag', data: { why: 'Write it on the parameter.' }, line: 1 }],
    },
    {
      name: 'a tag that is both allowed and refused',
      code: tsdoc('@see One.'),
      options: [{ allow: ['see'], refuse: { see: 'No.' } }],
      errors: [{ messageId: 'refused-tag', data: { why: 'No.' } }],
    },
    {
      name: 'a tag with a type',
      code: tsdoc('@returns {string} One.'),
      errors: [{ messageId: 'typed-tag', line: 1 }],
    },
    {
      name: 'a tag after a fenced block',
      code: tsdoc('```ts', 'run()', '```', '@since 1'),
      errors: [otherTag(DEFAULTS)],
    },
    {
      name: 'a comment once, with its first problem',
      code: `run()\n${tsdoc('@returns {string} One.', '@since 1')}`,
      errors: [{ messageId: 'typed-tag', line: 2, endLine: 5 }],
    },
  ],
})

vitest.describe('tsdoc-tags: types', () => {
  vitest.it('should take the allowed and the refused tags, and have three messages', () => {
    vitest
      .expectTypeOf<NonNullable<typeof tsdocTags.defaultOptions>>()
      .toEqualTypeOf<[{ allow?: string[]; refuse?: Record<string, string> }]>()
    vitest
      .expectTypeOf<keyof typeof tsdocTags.meta.messages>()
      .toEqualTypeOf<'other-tag' | 'refused-tag' | 'typed-tag'>()
  })
})
