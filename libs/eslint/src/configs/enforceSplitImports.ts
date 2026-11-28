import type { TSESLint } from '@typescript-eslint/utils'
import { bemojePlugin } from '../lib/bemojePlugin'

/**
 * A ready-made ESLint flat config entry that turns the rule `split-imports` on as an error: one import declaration
 * per imported name. Put it in the list a config file exports, with no plugin to register and no rule name to type.
 */
export const enforceSplitImports: TSESLint.FlatConfig.Config = {
  name: '@bemoje/eslint/split-imports',
  plugins: { bemoje: bemojePlugin },
  rules: { 'bemoje/split-imports': 'error' },
}
