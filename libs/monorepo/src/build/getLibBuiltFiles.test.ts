import { describe } from 'vitest'
import { expect } from 'vitest'
import { getLibBuiltFiles } from './getLibBuiltFiles'
import { it } from 'vitest'

describe(getLibBuiltFiles.name, () => {
  it('should list the package.json, the README, the code and its source maps', () => {
    expect(getLibBuiltFiles()).toEqual([
      'package.json',
      'README.md',
      'lib/index.js',
      'lib/index.d.ts',
      'lib/index.cjs',
      'lib/index.d.cts',
      'lib/index.js.map',
      'lib/index.cjs.map',
    ])
  })
})
