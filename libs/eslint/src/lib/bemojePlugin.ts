import type { TSESLint } from '@typescript-eslint/utils'
import { noBlankLineBetweenCommentAndDeclaration } from '../rules/noBlankLineBetweenCommentAndDeclaration'
import { splitImports } from '../rules/splitImports'

/**
 * The one plugin object that every ready-made config entry of this package registers, under the name `bemoje`.
 * ESLint accepts the same plugin name in several config entries only when it is the same object each time, so the
 * entries share this one. A rule's full name is `bemoje/<rule>`, for an `eslint-disable` comment.
 */
export const bemojePlugin = {
  meta: { name: '@bemoje/eslint' },
  rules: {
    'no-blank-line-between-comment-and-declaration': noBlankLineBetweenCommentAndDeclaration,
    'split-imports': splitImports,
  },
} satisfies TSESLint.FlatConfig.Plugin
