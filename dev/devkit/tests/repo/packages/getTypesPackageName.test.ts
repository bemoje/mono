import { describe } from 'vitest'
import { expect } from 'vitest'
import { getTypesPackageName } from '../../../src/repo/packages/getTypesPackageName'
import { it } from 'vitest'

describe(getTypesPackageName.name, () => {
  it('should name the @types package of a package', () => {
    expect(getTypesPackageName('fs-extra')).toBe('@types/fs-extra')
  })

  it('should name the @types package of a scoped package as DefinitelyTyped does', () => {
    expect(getTypesPackageName('@scope/name')).toBe('@types/scope__name')
  })
})
