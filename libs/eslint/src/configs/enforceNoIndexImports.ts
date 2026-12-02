import type { ConfigForEslint } from '../lib/ruleForEslint'
import { bemojePlugin } from '../lib/bemojePlugin'

/**
 * A ready-made ESLint flat config entry that turns the rule `no-index-imports` on as an error: a name imported from a
 * workspace package comes from the subpath of its file, not from the package's index. Put it in the list a config
 * file exports, with no plugin to register and no rule name to type.
 */
export const enforceNoIndexImports: ConfigForEslint = {
  name: '@bemoje/eslint/no-index-imports',
  plugins: { bemoje: bemojePlugin },
  rules: { 'bemoje/no-index-imports': 'error' },
}
