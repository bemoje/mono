import type { Linter } from 'eslint'
import { bemojePlugin } from './bemojePlugin'

/**
 * The recommended ESLint flat config entry, for any project with no setting: `no-blank-line-between-comment-and-declaration`
 * and `no-self-imports` as errors, `no-bare-rethrow` as a warning. The other rules need something first: see the README.
 */
export const bemojeRecommended: Linter.Config = {
  name: '@bemoje/eslint/recommended',
  plugins: { bemoje: bemojePlugin },
  rules: {
    'bemoje/no-blank-line-between-comment-and-declaration': 'error',
    'bemoje/no-self-imports': 'error',
    'bemoje/no-bare-rethrow': 'warn',
  },
}
