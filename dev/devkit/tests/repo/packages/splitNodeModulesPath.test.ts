import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { splitNodeModulesPath } from '../../../src/repo/packages/splitNodeModulesPath'

describe(splitNodeModulesPath.name, () => {
  it('should cut the path of an installed file at the node_modules directory', () => {
    expect(splitNodeModulesPath('node_modules/upath/dist/index.js')).toEqual(['', 'upath/dist/index.js'])
    expect(splitNodeModulesPath('libs/a/node_modules/@scope/pkg/index.js')).toEqual([
      'libs/a/',
      '@scope/pkg/index.js',
    ])
  })

  it('should cut at the last node_modules directory, where a package installed in another one is', () => {
    expect(splitNodeModulesPath('/repo/node_modules/a/node_modules/b/index.js')).toEqual([
      '/repo/node_modules/a/',
      'b/index.js',
    ])
  })
})
