import type { Linter } from 'eslint'
import { bemojePlugin } from './bemojePlugin'

/**
 * A ready-made ESLint flat config entry that turns the rule `no-bare-rethrow` on as an error: a caught value is thrown
 * on as an Error, not as it is. Put it in the list a config file exports, with no plugin to register and no rule name
 * to type.
 */
export const enforceNoBareRethrow: Linter.Config = {
  name: '@bemoje/eslint/no-bare-rethrow',
  plugins: { bemoje: bemojePlugin },
  rules: { 'bemoje/no-bare-rethrow': 'error' },
}
