import type { ESLint } from 'eslint'
import type { Linter } from 'eslint'
import { bemojePlugin } from './bemojePlugin'

/**
 * What `eslintPluginBemoje()` returns: ESLint's plugin type, with the meta and the rules that this one always has, and
 * a config that registers it and turns every rule on.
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

/**
 * ESLint plugin for Bemoje projects.
 */
export function eslintPluginBemoje(): EslintPluginBemoje {
  const rules = bemojePlugin.rules

  const plugins = {
    get 'eslint-plugin-bemoje'() {
      return eslintPluginBemoje()
    },
  }

  return {
    configs: {
      get recommended() {
        return {
          plugins,
          rules: Object.fromEntries(
            Object.keys(rules).map((name) => [`eslint-plugin-bemoje/${name}`, 'error' as const])
          ),
        }
      },
    },
    meta: { name: 'eslint-plugin-bemoje', version: '2.1.2' },
    rules,
  }
}
