import type { ESLint } from 'eslint'
import type { Rule } from 'eslint'
import pkg from '../package.json' with { type: 'json' }
import { booleanOptionOffByDefault } from './booleanOptionOffByDefault'
import { describeByName } from './describeByName'
import { exampleLink } from './exampleLink'
import { helperBelowCaller } from './helperBelowCaller'
import { maxCommentLineLength } from './maxCommentLineLength'
import { maxTsdocExampleLines } from './maxTsdocExampleLines'
import { noBannerComments } from './noBannerComments'
import { noBareRethrow } from './noBareRethrow'
import { noBlankLineBetweenCommentAndDeclaration } from './noBlankLineBetweenCommentAndDeclaration'
import { noDataInterface } from './noDataInterface'
import { noIndexImports } from './noIndexImports'
import { noPositionalBoolean } from './noPositionalBoolean'
import { noRemovalWithoutWaiting } from './noRemovalWithoutWaiting'
import { noSelfImports } from './noSelfImports'
import { noTemplateDisable } from './noTemplateDisable'
import { noTestWithoutAssertion } from './noTestWithoutAssertion'
import { noUncheckedFsWrites } from './noUncheckedFsWrites'
import { noUnresolvedNamesInComments } from './noUnresolvedNamesInComments'
import { oneNamedExport } from './oneNamedExport'
import { readonlyTable } from './readonlyTable'
import { splitImports } from './splitImports'
import { tsdocOnlyOnExports } from './tsdocOnlyOnExports'
import { tsdocTags } from './tsdocTags'
import { typedDefaultParameter } from './typedDefaultParameter'
import { uniqueExportNames } from './uniqueExportNames'

// The rules, as written with typescript-eslint.
const rules = {
  'boolean-option-off-by-default': booleanOptionOffByDefault,
  'describe-by-name': describeByName,
  'example-link': exampleLink,
  'helper-below-caller': helperBelowCaller,
  'max-comment-line-length': maxCommentLineLength,
  'max-tsdoc-example-lines': maxTsdocExampleLines,
  'no-banner-comments': noBannerComments,
  'no-bare-rethrow': noBareRethrow,
  'no-blank-line-between-comment-and-declaration': noBlankLineBetweenCommentAndDeclaration,
  'no-data-interface': noDataInterface,
  'no-index-imports': noIndexImports,
  'no-positional-boolean': noPositionalBoolean,
  'no-removal-without-waiting': noRemovalWithoutWaiting,
  'no-self-imports': noSelfImports,
  'no-template-disable': noTemplateDisable,
  'no-test-without-assertion': noTestWithoutAssertion,
  'no-unchecked-fs-writes': noUncheckedFsWrites,
  'no-unresolved-names-in-comments': noUnresolvedNamesInComments,
  'one-named-export': oneNamedExport,
  'readonly-table': readonlyTable,
  'split-imports': splitImports,
  'tsdoc-only-on-exports': tsdocOnlyOnExports,
  'tsdoc-tags': tsdocTags,
  'typed-default-parameter': typedDefaultParameter,
  'unique-export-names': uniqueExportNames,
}

/**
 * The plugin of this package's rules, registered under the name `'bemoje'`: a rule's full name is `'bemoje/<rule>'`,
 * for an `eslint-disable` comment. Its metadata holds the version of this package.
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
