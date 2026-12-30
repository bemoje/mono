import type { ESLint } from 'eslint'
import type { Rule } from 'eslint'
import pkg from '../package.json' with { type: 'json' }
import { exampleLink } from './exampleLink'
import { maxCommentLineLength } from './maxCommentLineLength'
import { noBannerComments } from './noBannerComments'
import { noBareRethrow } from './noBareRethrow'
import { noBlankLineBetweenCommentAndDeclaration } from './noBlankLineBetweenCommentAndDeclaration'
import { noCodeNamesInComments } from './noCodeNamesInComments'
import { noIndexImports } from './noIndexImports'
import { noSelfImports } from './noSelfImports'
import { noTemplateDisable } from './noTemplateDisable'
import { noUncheckedFsWrites } from './noUncheckedFsWrites'
import { oneNamedExport } from './oneNamedExport'
import { splitImports } from './splitImports'
import { tsdocOnlyOnExports } from './tsdocOnlyOnExports'
import { tsdocTags } from './tsdocTags'
import { uniqueExportNames } from './uniqueExportNames'

// The rules, as written with typescript-eslint.
const rules = {
  'example-link': exampleLink,
  'max-comment-line-length': maxCommentLineLength,
  'no-banner-comments': noBannerComments,
  'no-bare-rethrow': noBareRethrow,
  'no-blank-line-between-comment-and-declaration': noBlankLineBetweenCommentAndDeclaration,
  'no-code-names-in-comments': noCodeNamesInComments,
  'no-index-imports': noIndexImports,
  'no-self-imports': noSelfImports,
  'no-template-disable': noTemplateDisable,
  'no-unchecked-fs-writes': noUncheckedFsWrites,
  'one-named-export': oneNamedExport,
  'split-imports': splitImports,
  'tsdoc-only-on-exports': tsdocOnlyOnExports,
  'tsdoc-tags': tsdocTags,
  'unique-export-names': uniqueExportNames,
}

/**
 * The one plugin object that every ready-made config entry of this package registers, under the name `'bemoje'`.
 * ESLint accepts the same plugin name in several config entries only when it is the same object each time, so the
 * entries share this one. A rule's full name is `'bemoje/<rule>'`, for an `eslint-disable` comment. Its metadata holds
 * the version of this package.
 */
export const bemojePlugin = {
  meta: { name: '@bemoje/eslint', version: pkg.version },
  // The one cast of this package. A rule written with typescript-eslint is not
  // ESLint's rule type, only in its types, never in what runs: it asks for
  // typescript-eslint's rule context, which has members that ESLint's context
  // type does not, and its default options are a readonly array where ESLint's
  // are a mutable one.
  rules: rules as unknown as Record<keyof typeof rules, Rule.RuleModule>,
} satisfies ESLint.Plugin
