import * as vitest from 'vitest'
import { Linter } from 'eslint'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { bemojePlugin } from '../src/bemojePlugin'
import { noTemplateDisable } from '../src/noTemplateDisable'
import pluginVue from 'eslint-plugin-vue'
import vueParser from 'vue-eslint-parser'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const inTemplate = (...markup: string[]) => {
  return ['<template>', ...markup, '</template>'].join('\n')
}
const named = (markup: string) => {
  return { name: markup, filename: 'A.vue', code: inTemplate(markup, '<p />') }
}
const refused = (markup: string) => {
  return { ...named(markup), errors: [{ messageId: 'template-disable', line: 2, column: 0 } as const] }
}

new RuleTester({ languageOptions: { parser: vueParser } }).run('no-template-disable', noTemplateDisable, {
  valid: [
    named('<!-- eslint-disable-next-line vue/no-v-html -->'),
    named('<!-- eslint-disable-next-line vue/no-v-html -- made by the server -->'),
    named('<!-- eslint-disable-next-line vue/no-v-html -- as @rule-tester/no-template-disable asks -->'),
    named('<!-- eslint-disables nothing -->'),
    named('<!-- One, eslint-disable -->'),
    { name: 'a component with no markup', filename: 'A.vue', code: '<script>\nrun()\n</script>' },
    { name: 'a file that is no component', filename: 'a.js', code: "'<!-- eslint-disable -->'" },
  ],

  invalid: [
    refused('<!-- eslint-disable -->'),
    refused('<!-- eslint-disable vue/no-v-html -->'),
    refused('<!-- eslint-disable-line vue/no-v-html -->'),
    refused('<!-- eslint-enable -->'),
    refused('<!-- eslint-disable-next-line -->'),
    refused('<!-- eslint-disable-next-line -- made by the server -->'),
    refused('<!-- eslint-disable-next-line @rule-tester/no-template-disable -->'),
    {
      name: 'a directive outside every element',
      filename: 'A.vue',
      code: ['<!-- eslint-disable -->', inTemplate('<p />')].join('\n'),
      errors: [{ messageId: 'template-disable', line: 1 }],
    },
  ],
})

vitest.describe('no-template-disable', () => {
  const lint = (...markup: string[]) => {
    const config: Linter.Config = {
      files: ['**/*.vue'],
      plugins: { bemoje: bemojePlugin, vue: pluginVue },
      processor: 'vue/vue',
      languageOptions: { parser: vueParser },
      rules: { 'bemoje/no-template-disable': 'warn', 'vue/comment-directive': 'error', 'vue/no-v-html': 'error' },
    }
    return new Linter().verify(inTemplate(...markup), config, 'A.vue').map(({ ruleId, line }) => {
      return `${ruleId}:${line}`
    })
  }

  vitest.it('should report a directive that turns the rules off, though the Vue plugin obeys it', () => {
    vitest.expect(lint('<p v-html="a" />')).toEqual(['vue/no-v-html:2'])
    vitest.expect(lint('<!-- eslint-disable -->', '<p v-html="a" />')).toEqual(['bemoje/no-template-disable:2'])
  })

  vitest.it('should report a directive that names this rule, and the one it was to hide', () => {
    vitest
      .expect(
        lint(
          '<!-- eslint-disable-next-line bemoje/no-template-disable -->',
          '<!-- eslint-disable -->',
          '<p v-html="a" />'
        )
      )
      .toEqual(['bemoje/no-template-disable:2', 'bemoje/no-template-disable:3'])
  })

  vitest.it('should have one message', () => {
    vitest.expectTypeOf<keyof typeof noTemplateDisable.meta.messages>().toEqualTypeOf<'template-disable'>()
  })
})
