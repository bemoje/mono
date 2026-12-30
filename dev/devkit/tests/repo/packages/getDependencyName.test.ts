import { describe } from 'vitest'
import { expect } from 'vitest'
import { getDependencyName } from '../../../src/repo/packages/getDependencyName'
import { it } from 'vitest'

describe(getDependencyName.name, () => {
  it('should return an unscoped package name as is', () => {
    expect(getDependencyName('upath')).toBe('upath')
  })

  it('should strip the subpath of an unscoped package', () => {
    expect(getDependencyName('es-toolkit/array')).toBe('es-toolkit')
    expect(getDependencyName('fs-extra/lib/esm.mjs')).toBe('fs-extra')
  })

  it('should keep the scope of a scoped package', () => {
    expect(getDependencyName('@bemoje/string')).toBe('@bemoje/string')
    expect(getDependencyName('@bemoje/string/camelCase')).toBe('@bemoje/string')
  })
})
