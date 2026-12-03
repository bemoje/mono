import { describe } from 'vitest'
import { expect } from 'vitest'
import { getAppBuiltFiles } from '../getAppBuiltFiles'
import { it } from 'vitest'

describe(getAppBuiltFiles.name, () => {
  it('should list the bundle, its map, the bin file, the package.json, the README and the copied files', () => {
    expect(getAppBuiltFiles('app', ['schema.json'])).toEqual([
      'app.cjs',
      'app.cjs.map',
      'app.mjs',
      'package.json',
      'README.md',
      'schema.json',
    ])
    expect(getAppBuiltFiles('app')).toHaveLength(5)
  })
})
