import { describe } from 'vitest'
import { expect } from 'vitest'
import { getLibEntries } from '../repo/exports/getLibEntries'
import { it } from 'vitest'

describe(getLibEntries.name, () => {
  it('should make the index and each subpath an entry of its own, with its built files', () => {
    const entries = getLibEntries({
      sideEffects: ['./src/internal/enable.ts'],
      exports: { './filter': './src/filter.ts', '.': './src/index.ts', './enable': './src/internal/enable.ts' },
    })
    expect(entries).toEqual([
      {
        subpath: '.',
        kind: 'index',
        source: './src/index.ts',
        name: 'index',
        code: 'lib/index.js',
        types: 'lib/index.d.ts',
        sourceMap: 'lib/index.js.map',
      },
      {
        subpath: './filter',
        kind: 'value',
        source: './src/filter.ts',
        name: 'filter',
        code: 'lib/filter.js',
        types: 'lib/filter.d.ts',
        sourceMap: 'lib/filter.js.map',
      },
      {
        subpath: './enable',
        kind: 'side-effect',
        source: './src/internal/enable.ts',
        name: 'enable',
        code: 'lib/enable.js',
        types: 'lib/enable.d.ts',
        sourceMap: 'lib/enable.js.map',
      },
    ])
  })

  it('should give no two entries one built file where case does not count', () => {
    const entries = getLibEntries({
      exports: { './sortKeys': './src/sortKeys.ts', './SortKeys': './src/types/SortKeys.ts' },
    })
    expect(entries).toMatchObject([
      { kind: 'index' },
      { kind: 'value', code: 'lib/sortKeys.js' },
      { kind: 'type', code: 'lib/types/SortKeys.js' },
    ])
  })

  it('should give the index of a lib that names no exports', () => {
    expect(getLibEntries({})).toMatchObject([{ subpath: '.', source: './src/index.ts' }])
  })
})
