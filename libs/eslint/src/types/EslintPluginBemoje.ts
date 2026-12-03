import type { ESLint } from 'eslint'
import type { Linter } from 'eslint'

/**
 * What `eslintPluginBemoje()` returns: ESLint's plugin type, with the meta and the rules that this one always has, and
 * a config that registers it and turns on every rule that fits any file.
 */
export interface EslintPluginBemoje extends ESLint.Plugin {
  meta: NonNullable<ESLint.Plugin['meta']>
  rules: NonNullable<ESLint.Plugin['rules']>
  configs: {
    recommended: Linter.Config & {
      plugins: { 'eslint-plugin-bemoje': EslintPluginBemoje }
      rules: Linter.RulesRecord
    }
  }
}
