import type { Linter } from 'eslint'
import { bemojePlugin } from './bemojePlugin'

/**
 * A ready-made ESLint flat config entry that turns the rule `no-self-imports` on as an error: a file imports its own
 * package by a relative path, not by the package's name. Put it in the list a config file exports, with no plugin to
 * register and no rule name to type.
 */
export const enforceNoSelfImports: Linter.Config = {
  name: '@bemoje/eslint/no-self-imports',
  plugins: { bemoje: bemojePlugin },
  rules: { 'bemoje/no-self-imports': 'error' },
}
