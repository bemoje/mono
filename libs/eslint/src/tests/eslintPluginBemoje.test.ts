import { Linter } from 'eslint'
import { describe } from 'vitest'
import { eslintPluginBemoje } from '../eslintPluginBemoje'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(eslintPluginBemoje.name, () => {
  it('should return plugin with meta, rules, and configs', () => {
    const plugin = eslintPluginBemoje()
    expect(plugin.meta.name).toBe('eslint-plugin-bemoje')
    expect(plugin.rules).toHaveProperty('no-blank-line-between-comment-and-declaration')
  })

  it('should return recommended config via getter', () => {
    const plugin = eslintPluginBemoje()
    const recommended = plugin.configs.recommended
    expect(recommended).toHaveProperty('plugins')
    expect(recommended).toHaveProperty('rules')
    expect(Object.keys(recommended.rules)).toEqual([
      'eslint-plugin-bemoje/no-bare-rethrow',
      'eslint-plugin-bemoje/no-blank-line-between-comment-and-declaration',
      'eslint-plugin-bemoje/no-index-imports',
      'eslint-plugin-bemoje/no-self-imports',
      'eslint-plugin-bemoje/split-imports',
    ])
  })

  it('should leave out of the recommended config the rules that are for chosen files only', () => {
    const plugin = eslintPluginBemoje()
    expect(plugin.rules).toHaveProperty('one-named-export')
    expect(plugin.rules).toHaveProperty('unique-export-names')
    expect(plugin.configs.recommended.rules).not.toHaveProperty('eslint-plugin-bemoje/one-named-export')
    expect(plugin.configs.recommended.rules).not.toHaveProperty('eslint-plugin-bemoje/unique-export-names')
  })

  it('should return plugin recursively via plugins getter', () => {
    const plugin = eslintPluginBemoje()
    const recommended = plugin.configs.recommended
    const inner = recommended.plugins['eslint-plugin-bemoje']
    expect(inner.meta.name).toBe('eslint-plugin-bemoje')
  })
  it('is a plugin that the config type of ESLint takes with no cast, and its recommended config turns the rules on', () => {
    const plugin = eslintPluginBemoje()
    const registered: Linter.Config[] = [
      { plugins: { bemoje: plugin }, rules: { 'bemoje/split-imports': 'error' } },
    ]
    expect(
      new Linter().verify(`import { a, b } from "mod";`, registered, 'file.js').map((m) => {
        return m.ruleId
      })
    ).toEqual(['bemoje/split-imports'])

    const recommended: Linter.Config[] = [plugin.configs.recommended]
    expect(
      new Linter().verify(`import { a, b } from "mod";`, recommended, 'file.js').map((m) => {
        return m.ruleId
      })
    ).toEqual(['eslint-plugin-bemoje/split-imports'])
  })
})
