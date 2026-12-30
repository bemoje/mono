import type { LibSideEffectEntry } from '../../../src/repo/exports/LibSideEffectEntry'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getLibSideEffectEntries } from '../../../src/repo/exports/getLibSideEffectEntries'
import { it } from 'vitest'

describe(getLibSideEffectEntries.name, () => {
  it('should name each file of sideEffects by its file', () => {
    expect(getLibSideEffectEntries({ sideEffects: ['./src/internal/enable.ts'] })).toEqual([
      { name: 'enable', source: './src/internal/enable.ts' },
    ])
  })

  it('should give none when sideEffects is not a list', () => {
    expect(getLibSideEffectEntries({ sideEffects: false })).toEqual([])
    expect(getLibSideEffectEntries({})).toEqual([])
  })

  it('should be typed as the name and the source of each', () => {
    expectTypeOf(getLibSideEffectEntries({})).toEqualTypeOf<LibSideEffectEntry[]>()
  })
})
