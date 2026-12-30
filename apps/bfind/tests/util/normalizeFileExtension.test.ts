import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { normalizeFileExtension } from '../../src/util/normalizeFileExtension'

describe(normalizeFileExtension.name, () => {
  it('should give the extension with a dot, lower case', () => {
    expect(['ts', '.ts', 'TS', 'a.JPG'].map(normalizeFileExtension)).toEqual(['.ts', '.ts', '.ts', '.jpg'])
  })

  it('should give the last extension of more', () => {
    expect(normalizeFileExtension('.tar.gz')).toBe('.gz')
    expect(normalizeFileExtension('a.b.c')).toBe('.c')
  })

  it('should give nothing for nothing or a dot', () => {
    expect(normalizeFileExtension('')).toBe('')
    expect(normalizeFileExtension('.')).toBe('')
  })

  it('should give a dot for a name that ends with one', () => {
    expect(normalizeFileExtension('x.')).toBe('.')
    expect(normalizeFileExtension('..')).toBe('.')
  })
})
