import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { noBannerComments } from '../src/noBannerComments'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const named = (code: string) => {
  return { name: code, code }
}
const refused = (code: string) => {
  return { name: code, code, errors: [{ messageId: 'banner', line: 1 } as const] }
}

new RuleTester().run('no-banner-comments', noBannerComments, {
  valid: [
    named('// === compares, and so does'),
    named('// this: ==='),
    named('// a -> b, a -- b, a --- b'),
    named('// ** a pattern of files: **/*.ts'),
    named('// see dir/**/'),
    named('// - one'),
    named('//'),
    named("const row = '// ---'"),
    { name: 'an example', code: ['/**', ' * @example', ' * // --- One ---', ' */'].join('\n') },
  ],

  invalid: [
    refused('// --- Utils ---'),
    refused('// Utils ---'),
    refused('// ### Utils'),
    refused('// === Utils ==='),
    refused('// ==='),
    refused('// ---------'),
    refused('////////// Utils'),
    refused('// - - -'),
    refused('// \u2500\u2500\u2500 Utils'),
    refused('/* --- Utils */'),
    {
      name: 'a line of a TSDoc, reported at its first line',
      code: ['/**', ' * One.', ' * ***', ' */'].join('\n'),
      errors: [{ messageId: 'banner', line: 1, endLine: 4 }],
    },
    {
      name: 'a comment with two banners once',
      code: ['// ------', '// Utils', '// ------'].join('\n'),
      errors: [{ messageId: 'banner' }],
    },
  ],
})

vitest.describe('no-banner-comments: types', () => {
  vitest.it('should have one message', () => {
    vitest.expectTypeOf<keyof typeof noBannerComments.meta.messages>().toEqualTypeOf<'banner'>()
  })
})
