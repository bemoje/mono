import type { EslintPluginBemoje } from './types/EslintPluginBemoje'
import { bemojePlugin } from './bemojePlugin'

// The rules that are for the files a project chooses, not for every file: one export a file would report every config
// file with a default export, and unique names does nothing without the globs of the files to compare. They are not
// in the recommended config.
const FOR_CHOSEN_FILES = new Set(['one-named-export', 'unique-export-names'])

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
            Object.keys(rules)
              .filter((name) => {
                return !FOR_CHOSEN_FILES.has(name)
              })
              .map((name) => {
                return [`eslint-plugin-bemoje/${name}`, 'error' as const]
              })
          ),
        }
      },
    },
    meta: { name: 'eslint-plugin-bemoje', version: '2.1.2' },
    rules,
  }
}
