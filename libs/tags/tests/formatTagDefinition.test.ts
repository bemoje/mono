import { describe } from 'vitest'
import { expect } from 'vitest'
import { formatTagDefinition } from '../src/formatTagDefinition'
import { it } from 'vitest'

describe(formatTagDefinition.name, () => {
  it('should write each form of a definition as one line', () => {
    expect(formatTagDefinition('**/*.ts')).toBe('**/*.ts')
    expect(formatTagDefinition(['a/**', '!a/b/**'])).toBe('a/** !a/b/**')
    expect(formatTagDefinition({ files: 'src/**', any: ['a'], all: ['b', 'c'], not: [], what: 'x' })).toBe(
      'src/** any: a all: b c'
    )
    expect(formatTagDefinition({ not: ['workspace'] })).toBe('not: workspace')
  })
})
