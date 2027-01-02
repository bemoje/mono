import type { Rule } from 'eslint'
import { bemojePlugin } from '../src/bemojePlugin'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import pkg from '../package.json' with { type: 'json' }

describe('bemojePlugin', () => {
  it('names itself after the package and has its version', () => {
    expect(bemojePlugin.meta.name).toBe(pkg.name)
    expect(bemojePlugin.meta.version).toBe(pkg.version)
  })

  it('has the twenty-five rules', () => {
    expect(Object.keys(bemojePlugin.rules)).toEqual([
      'boolean-option-off-by-default',
      'describe-by-name',
      'example-link',
      'helper-below-caller',
      'max-comment-line-length',
      'max-tsdoc-example-lines',
      'no-banner-comments',
      'no-bare-rethrow',
      'no-blank-line-between-comment-and-declaration',
      'no-data-interface',
      'no-index-imports',
      'no-positional-boolean',
      'no-removal-without-waiting',
      'no-self-imports',
      'no-template-disable',
      'no-test-without-assertion',
      'no-unchecked-fs-writes',
      'no-unresolved-names-in-comments',
      'one-named-export',
      'readonly-table',
      'split-imports',
      'tsdoc-only-on-exports',
      'tsdoc-tags',
      'typed-default-parameter',
      'unique-export-names',
    ])
  })

  it('gives each rule as a rule of ESLint', () => {
    expectTypeOf(bemojePlugin.rules['no-unchecked-fs-writes']).toEqualTypeOf<Rule.RuleModule>()
  })
})
