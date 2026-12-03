import { AppBuiltFile } from '../AppBuiltFile'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe('AppBuiltFile', () => {
  it('should name the bundle, its source map and the bin file after the bin', () => {
    expect(AppBuiltFile.bundle('app')).toBe('app.cjs')
    expect(AppBuiltFile.sourceMap('app')).toBe('app.cjs.map')
    expect(AppBuiltFile.bin('app')).toBe('app.mjs')
  })
})
