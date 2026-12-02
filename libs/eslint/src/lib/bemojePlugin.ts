import type { PluginForEslint } from './ruleForEslint'
import { noBlankLineBetweenCommentAndDeclaration } from '../rules/noBlankLineBetweenCommentAndDeclaration'
import { noIndexImports } from '../rules/noIndexImports'
import { ruleForEslint } from './ruleForEslint'
import { splitImports } from '../rules/splitImports'

/**
 * The one plugin object that every ready-made config entry of this package registers, under the name `bemoje`.
 * ESLint accepts the same plugin name in several config entries only when it is the same object each time, so the
 * entries share this one. A rule's full name is `bemoje/<rule>`, for an `eslint-disable` comment.
 */
export const bemojePlugin: PluginForEslint = {
  meta: { name: '@bemoje/eslint' },
  rules: {
    'no-blank-line-between-comment-and-declaration': ruleForEslint(noBlankLineBetweenCommentAndDeclaration),
    'no-index-imports': ruleForEslint(noIndexImports),
    'split-imports': ruleForEslint(splitImports),
  },
}
