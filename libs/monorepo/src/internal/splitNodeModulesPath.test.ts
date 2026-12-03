import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { splitNodeModulesPath } from './splitNodeModulesPath'

describe(splitNodeModulesPath.name, () => {
  it('should cut the path of an installed file at the node_modules folder', () => {
    expect(splitNodeModulesPath('node_modules/upath/dist/index.js')).toEqual(['', 'upath/dist/index.js'])
    expect(splitNodeModulesPath('libs/a/node_modules/@scope/pkg/index.js')).toEqual([
      'libs/a/',
      '@scope/pkg/index.js',
    ])
  })

  it('should cut at the last node_modules folder, where a package installed in another one is', () => {
    expect(splitNodeModulesPath('/repo/node_modules/a/node_modules/b/index.js')).toEqual([
      '/repo/node_modules/a/',
      'b/index.js',
    ])
  })

  it('should give nothing for a path in no node_modules folder', () => {
    expect(splitNodeModulesPath('libs/a/src/index.ts')).toBeUndefined()
    expect(splitNodeModulesPath('libs/a/node_modules')).toBeUndefined()
  })
})
