import { bemojePlugin } from '../bemojePlugin'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import pkg from '../../package.json' with { type: 'json' }

describe('bemojePlugin', () => {
  it('names itself after the package and has its version', () => {
    expect(bemojePlugin.meta.name).toBe(pkg.name)
    expect(bemojePlugin.meta.version).toBe(pkg.version)
  })

  it('has the seven rules', () => {
    expect(Object.keys(bemojePlugin.rules)).toEqual([
      'no-bare-rethrow',
      'no-blank-line-between-comment-and-declaration',
      'no-index-imports',
      'no-self-imports',
      'one-named-export',
      'split-imports',
      'unique-export-names',
    ])
  })
})
