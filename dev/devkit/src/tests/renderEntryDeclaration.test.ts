import type { LibEntry } from '../repo/exports/LibEntry'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getLibEntries } from '../repo/exports/getLibEntries'
import { it } from 'vitest'
import { renderEntryDeclaration } from '../lib/build/renderEntryDeclaration'

describe(renderEntryDeclaration.name, () => {
  it('should give the one name of the entry from the declarations of the index', () => {
    const [, value, type, sideEffect] = getLibEntries({
      sideEffects: ['./src/internal/enable.ts'],
      exports: {
        './filter': './src/filter.ts',
        './Filter': './src/types/Filter.ts',
        './enable': './src/internal/enable.ts',
      },
    })
    expect(renderEntryDeclaration(value!)).toBe("export { filter } from './index.js'\n")
    expect(renderEntryDeclaration(type!)).toBe("export type { Filter } from '../index.js'\n")
    expect(renderEntryDeclaration(sideEffect!)).toBe('export {}\n')
  })

  it('should take an entry and give the text of its file', () => {
    expectTypeOf(renderEntryDeclaration).toEqualTypeOf<(entry: LibEntry) => string>()
  })
})
