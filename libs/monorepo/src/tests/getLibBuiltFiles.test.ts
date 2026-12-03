import { describe } from 'vitest'
import { expect } from 'vitest'
import { getLibBuiltFiles } from '../getLibBuiltFiles'
import { it } from 'vitest'

describe(getLibBuiltFiles.name, () => {
  it('should list the package.json, the README, the ESM code, its declaration file and its source map', () => {
    expect(getLibBuiltFiles()).toEqual([
      'package.json',
      'README.md',
      'lib/index.js',
      'lib/index.d.ts',
      'lib/index.js.map',
    ])
  })
})
