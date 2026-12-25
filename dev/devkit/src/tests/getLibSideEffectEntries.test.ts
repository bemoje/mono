import { describe } from 'vitest'
import { expect } from 'vitest'
import { getLibSideEffectEntries } from '../repo/exports/getLibSideEffectEntries'
import { it } from 'vitest'

describe(getLibSideEffectEntries.name, () => {
  it('should name each file of sideEffects by its file, with its built files', () => {
    expect(getLibSideEffectEntries({ sideEffects: ['./src/internal/enable.ts'] })).toEqual([
      {
        name: 'enable',
        source: './src/internal/enable.ts',
        code: 'lib/enable.js',
        types: 'lib/enable.d.ts',
        sourceMap: 'lib/enable.js.map',
      },
    ])
  })

  it('should give none when sideEffects is not a list', () => {
    expect(getLibSideEffectEntries({ sideEffects: false })).toEqual([])
    expect(getLibSideEffectEntries({})).toEqual([])
  })
})
