import type { PluginForEslint } from './ruleForEslint'
import { bemojePlugin } from './bemojePlugin'

/** What `eslintPluginBemoje()` returns: the plugin, and a config that registers it and turns every rule on. */
export interface EslintPluginBemoje extends PluginForEslint {
  configs: {
    recommended: {
      plugins: { 'eslint-plugin-bemoje': EslintPluginBemoje }
      rules: Record<string, 'error'>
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
