import type { TSESLint } from '@typescript-eslint/utils'
import { bemojePlugin } from '../lib/bemojePlugin'

/**
 * A ready-made ESLint flat config entry that turns the rule `no-blank-line-between-comment-and-declaration` on as an
 * error: a block comment over several lines has no blank line between it and the code right after it. Put it in the
 * list a config file exports, with no plugin to register and no rule name to type.
 */
export const enforceNoBlankLineBetweenCommentAndDeclaration: TSESLint.FlatConfig.Config = {
  name: '@bemoje/eslint/no-blank-line-between-comment-and-declaration',
  plugins: { bemoje: bemojePlugin },
  rules: { 'bemoje/no-blank-line-between-comment-and-declaration': 'error' },
}
